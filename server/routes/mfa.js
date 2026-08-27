const express = require("express");
const otplib = require("otplib");
const QRCode = require("qrcode");

const { users } = require("../data/store");

const router = express.Router();


// ========================================
// MFA SETUP
// ========================================

router.post("/mfa/setup", async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required."
      });
    }

    const user = users.find(
      user => user.id === userId
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // Generate TOTP secret
    const secret = otplib.authenticator.generateSecret();

    // Create authenticator URI
    const otpauthUrl =
      otplib.authenticator.keyuri(
        user.email,
        "SecureID",
        secret
      );

    // Generate QR code
    const qrCode =
      await QRCode.toDataURL(otpauthUrl);

    // Store temporarily for verification
    user.mfaSecret = secret;
    user.mfaEnabled = false;

    return res.status(200).json({
      success: true,
      message: "MFA setup initiated.",
      qrCode,
      secret
    });

  } catch (error) {
    console.error("MFA setup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to setup MFA."
    });
  }
});


// ========================================
// MFA VERIFY
// ========================================

router.post("/mfa/verify", async (req, res) => {
  try {
    const { userId, code } = req.body;

    if (!userId || !code) {
      return res.status(400).json({
        success: false,
        message: "User ID and MFA code are required."
      });
    }

    const user = users.find(
      user => user.id === userId
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    if (!user.mfaSecret) {
      return res.status(400).json({
        success: false,
        message: "MFA setup has not been initiated."
      });
    }

    // Verify authenticator code
    const isValid =
      otplib.authenticator.verify({
        token: code.toString(),
        secret: user.mfaSecret
      });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        code: "INVALID_MFA_CODE",
        message: "Invalid authentication code."
      });
    }

    user.mfaEnabled = true;

    return res.status(200).json({
      success: true,
      message: "MFA enabled successfully.",
      mfaEnabled: true
    });

  } catch (error) {
    console.error("MFA verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify MFA code."
    });
  }
});


module.exports = router;