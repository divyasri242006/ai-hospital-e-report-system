const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const RefreshToken = require("../models/RefreshToken");
const accessSecret = process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-in-prod";
const refreshSecret = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-in-prod";

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const generateAccessToken = (user) => {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, name: user.name, email: user.email },
    accessSecret,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m" }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    refreshSecret,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
};

const persistRefreshToken = async (userId, refreshToken) => {
  const payload = jwt.verify(refreshToken, refreshSecret);
  const expiresAt = new Date(payload.exp * 1000);

  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(refreshToken),
    expiresAt
  });
};

const rotateRefreshToken = async (oldRefreshToken, user) => {
  const oldHash = hashToken(oldRefreshToken);
  await RefreshToken.findOneAndUpdate(
    { tokenHash: oldHash, revokedAt: null },
    { revokedAt: new Date() }
  );

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await persistRefreshToken(user._id, refreshToken);

  return { accessToken, refreshToken };
};

const revokeRefreshToken = async (refreshToken) => {
  const tokenHash = hashToken(refreshToken);
  await RefreshToken.findOneAndUpdate({ tokenHash }, { revokedAt: new Date() });
};

const validateStoredRefreshToken = async (refreshToken) => {
  const tokenHash = hashToken(refreshToken);
  const doc = await RefreshToken.findOne({ tokenHash, revokedAt: null });
  if (!doc || doc.expiresAt < new Date()) {
    return null;
  }
  return doc;
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  persistRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  validateStoredRefreshToken
};
