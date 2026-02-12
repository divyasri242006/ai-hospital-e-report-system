const { body, param } = require("express-validator");
const MedicalReport = require("../models/MedicalReport");
const PatientProfile = require("../models/PatientProfile");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { extractTextFromFile } = require("../utils/fileExtraction");
const { generateAiSummary } = require("../services/aiService");

const createReportValidators = [
  body("patientId").isMongoId(),
  body("diagnosis").optional().isString(),
  body("treatmentNotes").optional().isString(),
  body("prescription").optional().isString()
];

const getReportValidators = [
  param("reportId").isMongoId()
];

const normalizeDemographics = (patientDetails = {}) => {
  const age = Number(patientDetails.age);
  return {
    ...(Number.isFinite(age) && age > 0 ? { age } : {}),
    ...(patientDetails.gender ? { gender: patientDetails.gender } : {}),
    ...(patientDetails.blood_type ? { bloodType: patientDetails.blood_type } : {}),
    ...(patientDetails.phone ? { phone: patientDetails.phone } : {}),
    ...(patientDetails.address ? { address: patientDetails.address } : {})
  };
};

const enrichReportFromAi = async ({ report, patientId, file }) => {
  if (!file) {
    return null;
  }

  const extracted = await extractTextFromFile(file);
  const sourceText = [
    report.diagnosis,
    report.treatmentNotes,
    report.prescription,
    extracted.text
  ]
    .filter(Boolean)
    .join("\n\n");

  const summary = await generateAiSummary(sourceText || "No medical text provided");
  const fields = summary.extracted_report_fields || {};

  if (!report.diagnosis) {
    report.diagnosis = fields.diagnosis || summary.clinical_summary || "AI summary generated. Clinical diagnosis pending physician confirmation.";
  }
  if (!report.treatmentNotes || report.treatmentNotes === "Patient uploaded record") {
    report.treatmentNotes = fields.treatment_notes || summary.recommended_followup || report.treatmentNotes;
  }
  if (!report.prescription) {
    report.prescription = fields.prescription || "No explicit prescription detected in uploaded report.";
  }
  if ((!report.reportType || report.reportType === "General" || report.reportType === "Patient Upload") && fields.report_type) {
    report.reportType = fields.report_type;
  }

  report.aiSummary = summary;
  await report.save();

  const demographics = normalizeDemographics(summary.patient_details);
  if (Object.keys(demographics).length > 0) {
    const existingProfile = await PatientProfile.findOne({ user: patientId });
    const mergedDemographics = {
      ...(existingProfile?.demographics?.toObject ? existingProfile.demographics.toObject() : existingProfile?.demographics || {}),
      ...demographics
    };
    await PatientProfile.findOneAndUpdate(
      { user: patientId },
      { $set: { demographics: mergedDemographics } },
      { new: true, upsert: true }
    );
  }

  const detectedName = summary.patient_details?.name;
  if (detectedName && detectedName.length > 2 && !detectedName.includes("@")) {
    await User.findByIdAndUpdate(patientId, { $set: { name: detectedName } });
  }

  return {
    summary,
    extractionMethod: extracted.extractionMethod
  };
};

const createReportByDoctor = asyncHandler(async (req, res) => {
  const { patientId, diagnosis = "", treatmentNotes = "", prescription = "", reportType = "General" } = req.body;
  const patient = await User.findOne({ _id: patientId, role: "patient" });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const report = await MedicalReport.create({
    patient: patientId,
    doctor: req.user.sub,
    diagnosis,
    treatmentNotes,
    prescription,
    reportType,
    fileUrl: req.file ? `/uploads/${req.file.filename}` : "",
    fileName: req.file ? req.file.originalname : "",
    createdByPatient: false
  });

  const ai = await enrichReportFromAi({ report, patientId, file: req.file });
  return res.status(201).json({ success: true, data: report, ai });
});

const createReportByPatient = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "File is required");
  }

  const report = await MedicalReport.create({
    patient: req.user.sub,
    doctor: null,
    diagnosis: "",
    treatmentNotes: req.body.treatmentNotes || "Patient uploaded record",
    prescription: "",
    reportType: req.body.reportType || "Patient Upload",
    fileUrl: `/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
    createdByPatient: true
  });

  const ai = await enrichReportFromAi({ report, patientId: req.user.sub, file: req.file });
  return res.status(201).json({ success: true, data: report, ai });
});

const listReports = asyncHandler(async (req, res) => {
  const query = req.user.role === "patient" ? { patient: req.user.sub } : {};
  const reports = await MedicalReport.find(query)
    .populate("patient", "name email")
    .populate("doctor", "name email")
    .sort({ createdAt: -1 });

  return res.json({ success: true, data: reports });
});

const getReportById = asyncHandler(async (req, res) => {
  const report = await MedicalReport.findById(req.params.reportId)
    .populate("patient", "name email")
    .populate("doctor", "name email");

  if (!report) {
    throw new ApiError(404, "Report not found");
  }

  if (req.user.role === "patient" && report.patient._id.toString() !== req.user.sub) {
    throw new ApiError(403, "Forbidden");
  }

  return res.json({ success: true, data: report });
});

module.exports = {
  createReportValidators,
  getReportValidators,
  createReportByDoctor,
  createReportByPatient,
  listReports,
  getReportById
};

