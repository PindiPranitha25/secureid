const crypto = require("crypto");
const bcrypt = require("bcryptjs");

function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

async function hashOtp(otp) {
  return bcrypt.hash(otp, 10);
}

async function verifyOtp(otp, otpHash) {
  return bcrypt.compare(otp, otpHash);
}

function generateChallengeId() {
  return crypto.randomUUID();
}

module.exports = {
  generateOtp,
  hashOtp,
  verifyOtp,
  generateChallengeId
};