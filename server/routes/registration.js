const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const { users, challenges } = require("../data/store");

const {
  generateOtp,
  hashOtp,
  generateChallengeId
} = require("../utils/otps");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const {
      fullName,
      email,
      countryCode,
      mobileNumber,
      password,
      termsAccepted
    } = req.body;

    // 1. Validate required fields
    if (
      !fullName ||
      !email ||
      !countryCode ||
      !mobileNumber ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    // 2. Validate terms
    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        message: "Please accept the Terms & Conditions."
      });
    }

    // 3. Check duplicate email
    const existingUser = users.find(
      user => user.email === email.toLowerCase()
    );

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    // 4. Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // 5. Create user
    const user = {
      id: crypto.randomUUID(),
      fullName,
      email: email.toLowerCase(),
      countryCode,
      mobileNumber,
      passwordHash,

      emailVerified: false,
      mobileVerified: false,
      mfaEnabled: false,

      createdAt: new Date().toISOString()
    };

    users.push(user);

    // 6. Generate email OTP
    const otp = generateOtp();

    // 7. Hash OTP before storing
    const otpHash = await hashOtp(otp);

    // 8. Create challenge ID
    const challengeId = generateChallengeId();

    // 9. Create OTP challenge
    const challenge = {
      challengeId,
      userId: user.id,
      channel: "email",
      otpHash,
      expiresAt: new Date(
        Date.now() + 3 * 60 * 1000
      ).toISOString(),
      attempts: 0,
      maxAttempts: 3,
      used: false
    };

    challenges.set(challengeId, challenge);

    // 10. Simulated email
    console.log("\n[SIMULATED EMAIL]");
    console.log(`To: ${user.email}`);
    console.log(`OTP: ${otp}`);
    console.log(`Challenge ID: ${challengeId}\n`);

    // 11. Send response
    return res.status(201).json({
  success: true,
  message: "Registration successful. Verify your email.",
  challengeId,
  userId: user.id
});

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

module.exports = router;