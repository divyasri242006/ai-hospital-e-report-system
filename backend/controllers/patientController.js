const { body, param } = require("express-validator");
const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");
const MedicalReport = require("../models/MedicalReport");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

const createPatientValidators = [
  body("name").trim().notEmpty(),
  body("email").isEmail(),
  body("password").isLength({ min: 8 })
];

const updatePatientValidators = [
  param("patientId").isMongoId()
];

const deletePatientValidators = [
  param("patientId").isMongoId()
];

const createPatient = asyncHandler(async (req, res) => {
  const { name, email, password, demographics = {}, history = {} } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "Patient email already exists");
  }

  const user = await User.create({ name, email, password, role: "patient" });
  const profile = await PatientProfile.create({ user: user._id, demographics, history });

  return res.status(201).json({
    success: true,
    data: { user, profile }
  });
});

const listPatients = asyncHandler(async (_req, res) => {
  const patients = await User.find({ role: "patient" }).select("name email createdAt");
  return res.json({ success: true, data: patients });
});

const getPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const user = await User.findOne({ _id: patientId, role: "patient" }).select("name email role");
  if (!user) {
    throw new ApiError(404, "Patient not found");
  }

  const profile = await PatientProfile.findOne({ user: patientId });
  const reports = await MedicalReport.find({ patient: patientId })
    .populate("doctor", "name email")
    .sort({ createdAt: -1 });

  return res.json({ success: true, data: { user, profile, reports } });
});

const updatePatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { name, demographics, history } = req.body;

  const user = await User.findOne({ _id: patientId, role: "patient" });
  if (!user) {
    throw new ApiError(404, "Patient not found");
  }

  if (name) {
    user.name = name;
    await user.save();
  }

  const profile = await PatientProfile.findOneAndUpdate(
    { user: patientId },
    {
      ...(demographics && { demographics }),
      ...(history && { history })
    },
    { new: true }
  );

  return res.json({ success: true, data: { user, profile } });
});

const getMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user.sub;
  const user = await User.findById(userId).select("name email role");
  const profile = await PatientProfile.findOne({ user: userId });
  const reports = await MedicalReport.find({ patient: userId }).populate("doctor", "name email").sort({ createdAt: -1 });

  return res.json({ success: true, data: { user, profile, reports } });
});

const deletePatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const user = await User.findOne({ _id: patientId, role: "patient" });
  if (!user) {
    throw new ApiError(404, "Patient not found");
  }

  await MedicalReport.deleteMany({ patient: patientId });
  await PatientProfile.findOneAndDelete({ user: patientId });
  await User.findByIdAndDelete(patientId);

  return res.json({ success: true, message: "Patient and related records deleted" });
});

module.exports = {
  createPatientValidators,
  updatePatientValidators,
  deletePatientValidators,
  createPatient,
  listPatients,
  getPatient,
  updatePatient,
  getMyProfile,
  deletePatient
};
