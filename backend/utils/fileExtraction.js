const fs = require("fs/promises");
const path = require("path");
const { OpenAI } = require("openai");

let pdfParse = null;
try {
  // Optional dependency. If unavailable, PDF extraction will fail gracefully.
  pdfParse = require("pdf-parse");
} catch (_error) {
  pdfParse = null;
}

const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const sanitizeText = (value) => {
  return String(value || "")
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const extractTextFromImageWithAI = async (filePath, mimeType) => {
  if (!process.env.OPENAI_API_KEY) {
    return {
      text: "",
      extractionMethod: "image-no-openai-key"
    };
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const buffer = await fs.readFile(filePath);
  const base64 = buffer.toString("base64");

  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: [
              "Extract the medically relevant text from this image.",
              "Return plain text only.",
              "Do not summarize yet."
            ].join("\n")
          },
          {
            type: "input_image",
            image_url: `data:${mimeType};base64,${base64}`
          }
        ]
      }
    ]
  });

  return {
    text: sanitizeText(response.output_text),
    extractionMethod: "image-openai-vision"
  };
};

const extractTextFromFile = async (file) => {
  if (!file?.path) {
    return { text: "", extractionMethod: "no-file" };
  }

  const extension = path.extname(file.originalname || file.path).toLowerCase();
  const mimeType = file.mimetype || "";

  try {
    if (extension === ".txt" || mimeType === "text/plain") {
      const text = await fs.readFile(file.path, "utf8");
      return { text: sanitizeText(text), extractionMethod: "text-file" };
    }

    if (extension === ".pdf" || mimeType === "application/pdf") {
      if (!pdfParse) {
        return { text: "", extractionMethod: "pdf-parser-missing" };
      }
      const buffer = await fs.readFile(file.path);
      const parsed = await pdfParse(buffer);
      return { text: sanitizeText(parsed.text), extractionMethod: "pdf-text" };
    }

    if (IMAGE_MIME_TYPES.has(mimeType)) {
      return extractTextFromImageWithAI(file.path, mimeType);
    }

    return { text: "", extractionMethod: "unsupported-file-type" };
  } catch (_error) {
    return { text: "", extractionMethod: "extraction-failed" };
  }
};

module.exports = {
  extractTextFromFile
};

