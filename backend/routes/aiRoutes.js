const express = require("express");
const { analyzeValidators, analyzeMedicalText } = require("../controllers/aiController");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.post(
  "/analyze",
  authMiddleware,
  allowRoles("patient", "doctor", "admin"),
  upload.single("file"),
  analyzeValidators,
  validateRequest,
  analyzeMedicalText
);

module.exports = router;
