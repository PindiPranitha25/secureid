const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

const mfaRoutes = require("./routes/mfa");
const registrationRoutes = require("./routes/registration");
const otpRoutes = require("./routes/otp");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend
app.use(
  express.static(
    path.join(__dirname, "../public")
  )
);

// API routes
app.use("/api", registrationRoutes);
app.use("/api", otpRoutes);
app.use("/api", mfaRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SecureID server is running"
  });
});

// Local development
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
  });
}


// Local development
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
  });
}

// Local development
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
  });
}

// Local development
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
  });
}
// Export app for Vercel
module.exports = app;