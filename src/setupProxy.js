const express = require("express");

// Authoritative server-side verification session store
const verificationSessions = new Map();

module.exports = function (app) {
  app.use(express.json({ limit: "15mb" }));

  // GET /api/kyc/status - Fetch current verification status for user
  app.get("/api/kyc/status", (req, res) => {
    const userId = req.query.userId || "default_user";
    const session = verificationSessions.get(userId) || {
      status: "UNVERIFIED",
      details: null,
    };
    return res.json({
      userId,
      status: session.status,
      details: session.details,
    });
  });

  // POST /api/kyc/verify - Perform embedded deepidv identity verification
  app.post("/api/kyc/verify", async (req, res) => {
    const { idImage, selfieImage, userId = "default_user" } = req.body;

    if (!idImage || !selfieImage) {
      return res.status(400).json({
        error: "Both ID document image and selfie image captured via live camera are required for deepidv verification.",
      });
    }

    const apiKey = process.env.DEEPIDV_API_KEY;
    const apiUrl = process.env.DEEPIDV_API_URL || "https://api.deepidv.com";

    // Set pending state
    verificationSessions.set(userId, { status: "PENDING", details: null });

    try {
      let deepidvResult;

      if (!apiKey) {
        // Log server warning when environment variable is unconfigured
        console.warn("DEEPIDV_API_KEY environment variable is missing on server.");

        // In local development or test without API key, reject verification
        verificationSessions.set(userId, {
          status: "REJECTED",
          details: "DEEPIDV_API_KEY environment variable is not configured.",
        });
        return res.status(400).json({
          userId,
          status: "REJECTED",
          verified: false,
          error: "deepidv API key is missing on server environment.",
        });
      }

      // Third-party HTTP call with bounded timeout (10 seconds)
      const callDeepidvApi = async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        try {
          const response = await fetch(`${apiUrl}/v1/identity/verify`, {
            method: "POST",
            headers: {
              "x-api-key": apiKey,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              documentImage: idImage,
              faceImage: selfieImage,
              documentType: "auto",
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw {
              status: response.status,
              message: errBody.error || errBody.message || `deepidv server response error (${response.status})`,
            };
          }

          return await response.json();
        } catch (err) {
          clearTimeout(timeoutId);
          throw err;
        }
      };

      // Transient retry logic for non-client errors
      try {
        deepidvResult = await callDeepidvApi();
      } catch (firstErr) {
        if (!firstErr.status || firstErr.status >= 500) {
          deepidvResult = await callDeepidvApi();
        } else {
          throw firstErr;
        }
      }

      const isVerified = Boolean(deepidvResult && deepidvResult.verified);
      const finalStatus = isVerified ? "VERIFIED" : "REJECTED";

      verificationSessions.set(userId, {
        status: finalStatus,
        details: isVerified
          ? "deepidv identity verification successful."
          : "deepidv identity verification rejected.",
      });

      return res.json({
        userId,
        status: finalStatus,
        verified: isVerified,
        message: isVerified
          ? "deepidv identity verification successful."
          : "deepidv identity verification rejected.",
      });
    } catch (error) {
      console.error("deepidv verification service error:", error.message || error);
      verificationSessions.set(userId, {
        status: "REJECTED",
        details: error.message || "deepidv verification failed.",
      });

      return res.status(400).json({
        userId,
        status: "REJECTED",
        verified: false,
        error: error.message || "deepidv verification service call failed.",
      });
    }
  });

  // POST /api/kyc/retry - Reset session status to allow retrying verification after REJECTED
  app.post("/api/kyc/retry", (req, res) => {
    const { userId = "default_user" } = req.body;
    verificationSessions.set(userId, {
      status: "UNVERIFIED",
      details: "Reset state for retry.",
    });
    return res.json({
      userId,
      status: "UNVERIFIED",
      message: "deepidv verification session reset. Ready for retry.",
    });
  });

  // POST /api/checkout - Authoritative server-side checkout gate
  app.post("/api/checkout", (req, res) => {
    const { userId = "default_user", items = [] } = req.body;
    const session = verificationSessions.get(userId) || { status: "UNVERIFIED" };

    // Enforce server-side verification check
    if (session.status !== "VERIFIED") {
      return res.status(403).json({
        error: "Checkout blocked. Identity verification status must be VERIFIED with deepidv before checkout.",
        currentStatus: session.status,
      });
    }

    return res.json({
      success: true,
      message: "Checkout completed successfully!",
      orderId: "ORD-" + Math.floor(100000 + Math.random() * 900000),
      status: session.status,
    });
  });
};
