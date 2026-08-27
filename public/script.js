const registrationForm =
  document.getElementById("registrationForm");

const passwordInput =
  document.getElementById("password");

const togglePassword =
  document.getElementById("togglePassword");

const formError =
  document.getElementById("formError");


// =========================================================
// SHOW / HIDE PASSWORD
// =========================================================

togglePassword.addEventListener("click", () => {
  const isPassword =
    passwordInput.type === "password";

  passwordInput.type =
    isPassword ? "text" : "password";

  togglePassword.textContent =
    isPassword ? "Hide" : "Show";
});


// =========================================================
// PASSWORD REQUIREMENT INDICATORS
// =========================================================

passwordInput.addEventListener("input", () => {
  const password = passwordInput.value;

  document.getElementById("lengthRule").style.color =
    password.length >= 8 ? "green" : "";

  document.getElementById("uppercaseRule").style.color =
    /[A-Z]/.test(password) ? "green" : "";

  document.getElementById("numberRule").style.color =
    /[0-9]/.test(password) ? "green" : "";

  document.getElementById("specialRule").style.color =
    /[^A-Za-z0-9]/.test(password) ? "green" : "";
});


// =========================================================
// OTP BOX HANDLER
// =========================================================

function setupOtpBoxes(prefix) {

  const boxes = Array.from(
    document.querySelectorAll(`[id^="${prefix}"]`)
  );

  boxes.forEach((box, index) => {

    // -----------------------------------------
    // Only allow numbers
    // -----------------------------------------

    box.addEventListener("input", () => {

      box.value =
        box.value.replace(/\D/g, "").slice(0, 1);

      // Move to next box
      if (
        box.value &&
        index < boxes.length - 1
      ) {
        boxes[index + 1].focus();
      }
    });


    // -----------------------------------------
    // Keyboard navigation
    // -----------------------------------------

    box.addEventListener("keydown", (event) => {

      // Backspace
      if (
        event.key === "Backspace" &&
        !box.value &&
        index > 0
      ) {
        boxes[index - 1].focus();
      }


      // Left arrow
      if (
        event.key === "ArrowLeft" &&
        index > 0
      ) {
        event.preventDefault();

        boxes[index - 1].focus();
      }


      // Right arrow
      if (
        event.key === "ArrowRight" &&
        index < boxes.length - 1
      ) {
        event.preventDefault();

        boxes[index + 1].focus();
      }

    });


    // -----------------------------------------
    // Paste complete OTP
    // -----------------------------------------

    box.addEventListener("paste", (event) => {

      event.preventDefault();

      const pastedData =
        event.clipboardData
          .getData("text")
          .replace(/\D/g, "")
          .slice(0, boxes.length);


      pastedData
        .split("")
        .forEach((digit, i) => {
          boxes[i].value = digit;
        });


      if (pastedData.length > 0) {

        const focusIndex =
          Math.min(
            pastedData.length,
            boxes.length
          ) - 1;

        boxes[focusIndex].focus();
      }

    });

  });
}


// =========================================================
// GET COMPLETE OTP
// =========================================================

function getOtpValue(prefix) {

  return Array.from(
    document.querySelectorAll(`[id^="${prefix}"]`)
  )
    .map(box => box.value)
    .join("");
}


// Initialize OTP boxes

setupOtpBoxes("emailOtp");
setupOtpBoxes("smsOtp");
setupOtpBoxes("mfaCode");


// =========================================================
// SHOW EMAIL OTP SCREEN
// =========================================================

function showEmailOtpScreen() {

  document
    .getElementById("registrationScreen")
    .classList.add("hidden");

  document
    .getElementById("emailOtpScreen")
    .classList.remove("hidden");
}


// =========================================================
// SHOW SMS OTP SCREEN
// =========================================================

function showSmsOtpScreen() {

  document
    .getElementById("emailOtpScreen")
    .classList.add("hidden");

  document
    .getElementById("smsOtpScreen")
    .classList.remove("hidden");
}


// =========================================================
// SHOW MFA SETUP SCREEN
// =========================================================

function showMfaSetupScreen() {

  document
    .getElementById("smsOtpScreen")
    .classList.add("hidden");

  document
    .getElementById("mfaSetupScreen")
    .classList.remove("hidden");
}


// =========================================================
// REGISTRATION
// =========================================================

registrationForm.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();

    formError.textContent = "";


    const fullName =
      document
        .getElementById("fullName")
        .value
        .trim();


    const email =
      document
        .getElementById("email")
        .value
        .trim();


    const countryCode =
      document
        .getElementById("countryCode")
        .value;


    const mobileNumber =
      document
        .getElementById("mobileNumber")
        .value
        .trim();


    const password =
      document
        .getElementById("password")
        .value;


    const termsAccepted =
      document
        .getElementById("termsAccepted")
        .checked;


    if (!termsAccepted) {

      formError.textContent =
        "Please accept the Terms & Conditions.";

      return;
    }


    try {

      const response =
        await fetch(
          "/api/register",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              fullName,
              email,
              countryCode,
              mobileNumber,
              password,
              termsAccepted
            })
          }
        );


      const data =
        await response.json();


      if (!response.ok) {

        formError.textContent =
          data.message ||
          "Registration failed.";

        return;
      }


      console.log(
        "Registration successful:",
        data
      );


      // Save IDs
      window.emailChallengeId =
        data.challengeId;

      window.userId =
        data.userId;


      // Show Email OTP
      showEmailOtpScreen();

    }

    catch (error) {

      console.error(error);

      formError.textContent =
        "Unable to connect to the server.";
    }

  }
);


// =========================================================
// VERIFY EMAIL OTP
// =========================================================

const verifyEmailOtpButton =
  document.getElementById(
    "verifyEmailOtpButton"
  );


verifyEmailOtpButton.addEventListener(
  "click",
  async () => {

    const otp =
      getOtpValue("emailOtp");


    const errorElement =
      document.getElementById(
        "emailOtpError"
      );


    errorElement.textContent = "";


    // Validate OTP
    if (!/^\d{6}$/.test(otp)) {

      errorElement.textContent =
        "Please enter a valid 6-digit code.";

      return;
    }


    try {

      const response =
        await fetch(
          "/api/verify-email-otp",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              challengeId:
                window.emailChallengeId,

              otp: otp
            })
          }
        );


      const data =
        await response.json();


      console.log(
        "Email OTP response:",
        data
      );


      if (!response.ok) {

        if (
          data.code ===
          "INVALID_OTP"
        ) {

          errorElement.textContent =
            `Incorrect code. You have ${data.remainingAttempts} attempts left.`;
        }

        else if (
          data.code ===
          "MAX_ATTEMPTS"
        ) {

          errorElement.textContent =
            "Maximum attempts reached. Please request a new code.";
        }

        else if (
          data.code ===
          "OTP_EXPIRED"
        ) {

          errorElement.textContent =
            "This code has expired.";
        }

        else {

          errorElement.textContent =
            data.message ||
            "Verification failed.";
        }

        return;
      }


      console.log(
        "Email verified successfully"
      );


      // -----------------------------------------
      // Request SMS OTP
      // -----------------------------------------

      const smsResponse =
        await fetch(
          "/api/send-sms-otp",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              challengeId:
                window.emailChallengeId
            })
          }
        );


      const smsData =
        await smsResponse.json();


      console.log(
        "SMS OTP response:",
        smsData
      );


      if (!smsResponse.ok) {

        errorElement.textContent =
          smsData.message ||
          "Unable to send SMS OTP.";

        return;
      }


      // Save SMS challenge ID
      window.smsChallengeId =
        smsData.challengeId;


      // Show SMS screen
      showSmsOtpScreen();

    }

    catch (error) {

      console.error(
        "Email OTP verification error:",
        error
      );

      errorElement.textContent =
        "Unable to connect to the server.";
    }

  }
);


// =========================================================
// VERIFY SMS OTP
// =========================================================

const verifySmsOtpButton =
  document.getElementById(
    "verifySmsOtpButton"
  );


verifySmsOtpButton.addEventListener(
  "click",
  async () => {

    const otp =
      getOtpValue("smsOtp");


    const errorElement =
      document.getElementById(
        "smsOtpError"
      );


    errorElement.textContent = "";


    // Validate OTP
    if (!/^\d{6}$/.test(otp)) {

      errorElement.textContent =
        "Please enter a valid 6-digit code.";

      return;
    }


    try {

      const response =
        await fetch(
          "/api/verify-sms-otp",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              challengeId:
                window.smsChallengeId,

              otp: otp
            })
          }
        );


      const data =
        await response.json();


      console.log(
        "SMS OTP response:",
        data
      );


      if (!response.ok) {

        if (
          data.code ===
          "INVALID_OTP"
        ) {

          errorElement.textContent =
            `Incorrect code. You have ${data.remainingAttempts} attempts left.`;
        }

        else if (
          data.code ===
          "MAX_ATTEMPTS"
        ) {

          errorElement.textContent =
            "Maximum attempts reached. Please request a new code.";
        }

        else if (
          data.code ===
          "OTP_EXPIRED"
        ) {

          errorElement.textContent =
            "This code has expired.";
        }

        else {

          errorElement.textContent =
            data.message ||
            "Verification failed.";
        }

        return;
      }


      console.log(
        "Mobile number verified successfully"
      );


      showMfaSetupScreen();

    }

    catch (error) {

      console.error(
        "SMS OTP verification error:",
        error
      );

      errorElement.textContent =
        "Unable to connect to the server.";
    }

  }
);


// =========================================================
// AUTHENTICATOR APP MFA SETUP
// =========================================================

const authenticatorOption =
  document.getElementById(
    "authenticatorOption"
  );


authenticatorOption.addEventListener(
  "click",
  async () => {

    const errorElement =
      document.getElementById(
        "mfaSetupError"
      );


    errorElement.textContent = "";


    try {

      const response =
        await fetch(
          "/api/mfa/setup",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              userId:
                window.userId
            })
          }
        );


      const data =
        await response.json();


      console.log(
        "MFA setup response:",
        data
      );


      if (!response.ok) {

        errorElement.textContent =
          data.message ||
          "Unable to setup MFA.";

        return;
      }


      // Display QR code
      document
        .getElementById("mfaQrCode")
        .src = data.qrCode;


      // Display secret
      document
        .getElementById("mfaSecret")
        .textContent = data.secret;


      // Hide MFA selection
      document
        .getElementById("mfaSetupScreen")
        .classList.add("hidden");


      // Show authenticator setup
      document
        .getElementById(
          "authenticatorSetupScreen"
        )
        .classList.remove("hidden");

    }

    catch (error) {

      console.error(
        "MFA setup error:",
        error
      );

      errorElement.textContent =
        "Unable to connect to the server.";
    }

  }
);


// =========================================================
// CONTINUE FROM AUTHENTICATOR SETUP
// =========================================================

const continueAuthenticatorButton =
  document.getElementById(
    "continueAuthenticatorButton"
  );


continueAuthenticatorButton.addEventListener(
  "click",
  () => {

    document
      .getElementById(
        "authenticatorSetupScreen"
      )
      .classList.add("hidden");


    document
      .getElementById(
        "authenticatorVerifyScreen"
      )
      .classList.remove("hidden");

  }
);


// =========================================================
// VERIFY AUTHENTICATOR MFA
// =========================================================

const verifyMfaButton =
  document.getElementById(
    "verifyMfaButton"
  );


verifyMfaButton.addEventListener(
  "click",
  async () => {

    const code =
      getOtpValue("mfaCode");


    const errorElement =
      document.getElementById(
        "mfaVerifyError"
      );


    errorElement.textContent = "";


    if (!/^\d{6}$/.test(code)) {

      errorElement.textContent =
        "Please enter a valid 6-digit code.";

      return;
    }


    try {

      const response =
        await fetch(
          "/api/mfa/verify",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              userId:
                window.userId,

              code: code
            })
          }
        );


      const data =
        await response.json();


      console.log(
        "MFA verification response:",
        data
      );


      if (!response.ok) {

        errorElement.textContent =
          data.message ||
          "Invalid authentication code.";

        return;
      }


      console.log(
        "MFA enabled successfully"
      );


      // Hide MFA verification
      document
        .getElementById(
          "authenticatorVerifyScreen"
        )
        .classList.add("hidden");


      // Show success screen
      document
        .getElementById(
          "registrationSuccessScreen"
        )
        .classList.remove("hidden");

    }

    catch (error) {

      console.error(
        "MFA verification error:",
        error
      );

      errorElement.textContent =
        "Unable to connect to the server.";
    }

  }
);