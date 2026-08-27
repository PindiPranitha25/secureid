const express = require("express");

const { users, challenges } = require("../data/store");

const {
  generateOtp,
  hashOtp,
  verifyOtp,
  generateChallengeId
} = require("../utils/otps");

const router = express.Router();

router.post("/verify-email-otp", async (req, res) => {
  try {
    const { challengeId, otp } = req.body;

    if (!challengeId || !otp) {
      return res.status(400).json({
        success: false,
        message: "Challenge ID and OTP are required."
      });
    }

    const challenge = challenges.get(challengeId);

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: "OTP challenge not found."
      });
    }

    if (challenge.channel !== "email") {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP challenge."
      });
    }

    if (challenge.used) {
      return res.status(400).json({
        success: false,
        message: "This OTP has already been used."
      });
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      return res.status(429).json({
        success: false,
        code: "MAX_ATTEMPTS",
        message: "Maximum attempts reached. Please request a new code."
      });
    }

    if (Date.now() >= new Date(challenge.expiresAt).getTime()) {
      return res.status(400).json({
        success: false,
        code: "OTP_EXPIRED",
        message: "This code has expired."
      });
    }

    const isValid = await verifyOtp(
      otp.toString(),
      challenge.otpHash
    );

    if (!isValid) {
      challenge.attempts += 1;

      const remainingAttempts =
        challenge.maxAttempts - challenge.attempts;

      if (remainingAttempts <= 0) {
        return res.status(429).json({
          success: false,
          code: "MAX_ATTEMPTS",
          message: "Maximum attempts reached. Please request a new code."
        });
      }

      return res.status(400).json({
        success: false,
        code: "INVALID_OTP",
        message: "Incorrect code. Please try again.",
        remainingAttempts
      });
    }

    challenge.used = true;

    const user = users.find(
      user => user.id === challenge.userId
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    user.emailVerified = true;

    return res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      emailVerified: true
    });

  } catch (error) {
    console.error("Email OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

router.post("/send-sms-otp", async (req, res) => {
  try {
    const { challengeId } = req.body;

    // 1. Check that the email verification challenge ID was provided
    if (!challengeId) {
      return res.status(400).json({
        success: false,
        message: "Challenge ID is required."
      });
    }

    // 2. Find the email challenge
    const emailChallenge = challenges.get(challengeId);

    if (!emailChallenge) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found."
      });
    }

    // 3. Make sure email verification was completed
    if (emailChallenge.channel !== "email" || !emailChallenge.used) {
      return res.status(400).json({
        success: false,
        message: "Email verification is required first."
      });
    }

    // 4. Find the user
    const user = users.find(
      user => user.id === emailChallenge.userId
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // 5. Generate SMS OTP
    const otp = generateOtp();

    // 6. Hash OTP before storing
    const otpHash = await hashOtp(otp);

    // 7. Create a new SMS challenge
    const smsChallengeId = generateChallengeId();

    const smsChallenge = {
      challengeId: smsChallengeId,
      userId: user.id,
      channel: "sms",
      otpHash,
      expiresAt: new Date(
        Date.now() + 3 * 60 * 1000
      ).toISOString(),
      attempts: 0,
      maxAttempts: 3,
      used: false
    };

    challenges.set(smsChallengeId, smsChallenge);

    // 8. Simulated SMS
    console.log("\n[SIMULATED SMS]");
    console.log(
      `To: ${user.countryCode}${user.mobileNumber}`
    );
    console.log(`OTP: ${otp}`);
    console.log(`Challenge ID: ${smsChallengeId}\n`);

    // 9. Return only the challenge ID
    return res.status(200).json({
      success: true,
      message: "SMS OTP sent successfully.",
      challengeId: smsChallengeId
    });

  } catch (error) {
    console.error("SMS OTP generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

router.post("/verify-sms-otp", async (req, res) => {
  try {
    const { challengeId, otp } = req.body;

    // 1. Validate input
    if (!challengeId || !otp) {
      return res.status(400).json({
        success: false,
        message: "Challenge ID and OTP are required."
      });
    }

    // 2. Find SMS challenge
    const challenge = challenges.get(challengeId);

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: "OTP challenge not found."
      });
    }

    // 3. Make sure this is an SMS challenge
    if (challenge.channel !== "sms") {
      return res.status(400).json({
        success: false,
        message: "Invalid SMS OTP challenge."
      });
    }

    // 4. Check whether OTP was already used
    if (challenge.used) {
      return res.status(400).json({
        success: false,
        message: "This OTP has already been used."
      });
    }

    // 5. Check maximum attempts
    if (challenge.attempts >= challenge.maxAttempts) {
      return res.status(429).json({
        success: false,
        code: "MAX_ATTEMPTS",
        message: "Maximum attempts reached. Please request a new code."
      });
    }

    // 6. Check expiry
    if (Date.now() >= new Date(challenge.expiresAt).getTime()) {
      return res.status(400).json({
        success: false,
        code: "OTP_EXPIRED",
        message: "This code has expired."
      });
    }

    // 7. Verify OTP
    const isValid = await verifyOtp(
      otp.toString(),
      challenge.otpHash
    );

    // 8. Wrong OTP
    if (!isValid) {
      challenge.attempts += 1;

      const remainingAttempts =
        challenge.maxAttempts - challenge.attempts;

      if (remainingAttempts <= 0) {
        return res.status(429).json({
          success: false,
          code: "MAX_ATTEMPTS",
          message: "Maximum attempts reached. Please request a new code."
        });
      }

      return res.status(400).json({
        success: false,
        code: "INVALID_OTP",
        message: "Incorrect code. Please try again.",
        remainingAttempts
      });
    }

    // 9. Mark challenge as used
    challenge.used = true;

    // 10. Find user
    const user = users.find(
      user => user.id === challenge.userId
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // 11. Mark mobile as verified
    user.mobileVerified = true;

    // 12. Success
    return res.status(200).json({
      success: true,
      message: "Mobile number verified successfully.",
      mobileVerified: true
    });

  } catch (error) {
    console.error("SMS OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

module.exports = router;