const { body } = require("express-validator");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const {
  generateAccessToken,
  generateRefreshToken,
  persistRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  validateStoredRefreshToken
} = require("../services/tokenService");
const refreshSecret = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-in-prod";

const signupValidators = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  body("role").optional().isIn(["patient", "doctor", "admin"])
];

const loginValidators = [
  body("email").isEmail(),
  body("password").notEmpty()
];

const signup = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "Email already in use");
  }

  const user = await User.create({ name, email, password, role: role || "patient" });

  if (user.role === "patient") {
    await PatientProfile.create({ user: user._id, demographics: {}, history: {} });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await persistRefreshToken(user._id, refreshToken);

  return res.status(201).json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      refreshToken
    }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid credentials");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await persistRefreshToken(user._id, refreshToken);

  return res.json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      refreshToken
    }
  });
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new ApiError(400, "Refresh token is required");
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, refreshSecret);
  } catch (_error) {
    throw new ApiError(401, "Invalid refresh token");
  }

  const tokenRecord = await validateStoredRefreshToken(refreshToken);
  if (!tokenRecord) {
    throw new ApiError(401, "Refresh token revoked or expired");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const tokens = await rotateRefreshToken(refreshToken, user);

  return res.json({
    success: true,
    data: tokens
  });
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  return res.json({ success: true, message: "Logged out" });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.sub).select("name email role");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res.json({ success: true, data: user });
});

module.exports = {
  signupValidators,
  loginValidators,
  signup,
  login,
  refresh,
  logout,
  me
};
