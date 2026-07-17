import React, { useState, useEffect } from "react";
import "./KycVerification.css";

const KycVerification = ({ onVerificationSuccess }) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [kycStatus, setKycStatus] = useState("unverified"); // unverified, pending, verified, rejected
  const [error, setError] = useState("");

  // Check existing verification status in localStorage on mount
  useEffect(() => {
    const storedStatus = localStorage.getItem("deepidv_kyc_status");
    const storedSessionId = localStorage.getItem("deepidv_kyc_session_id");

    if (storedStatus) {
      setKycStatus(storedStatus);
      if (storedStatus === "verified" && onVerificationSuccess) {
        onVerificationSuccess();
      }
    }
    if (storedSessionId) {
      setSessionId(storedSessionId);
    }
  }, [onVerificationSuccess]);

  const handleStartVerification = async (e) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // In a real production app, the deepidv session should be created by the backend to avoid exposing secret keys.
      // If client-side requests are allowed via proxy/endpoint or configured API keys:
      const apiKey = process.env.REACT_APP_DEEPIDV_API_KEY;

      let sessionData;
      if (apiKey) {
        // Real API call to deepidv
        const response = await fetch("https://api.deepidv.com/v1/sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            email: email,
            workflowId: process.env.REACT_APP_DEEPIDV_WORKFLOW_ID || undefined
          })
        });

        if (!response.ok) {
          throw new Error(`Failed to create verification session: ${response.statusText}`);
        }
        sessionData = await response.json();
      } else {
        // Fallback or development simulated session creation
        console.warn("REACT_APP_DEEPIDV_API_KEY is not defined. Simulating deepidv session creation.");
        sessionData = {
          id: `sess_${Math.random().toString(36).substr(2, 9)}`,
          status: "pending",
          url: "https://verify.deepidv.com/start-verification"
        };
      }

      setSessionId(sessionData.id);
      setKycStatus("pending");
      localStorage.setItem("deepidv_kyc_status", "pending");
      localStorage.setItem("deepidv_kyc_session_id", sessionData.id);

      // Open verification link in a new tab if returned
      if (sessionData.url) {
        window.open(sessionData.url, "_blank");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const checkSessionStatus = async () => {
    if (!sessionId) return;

    setLoading(true);
    setError("");

    try {
      const apiKey = process.env.REACT_APP_DEEPIDV_API_KEY;

      let currentStatus = "pending";
      if (apiKey) {
        const response = await fetch(`https://api.deepidv.com/v1/sessions/${sessionId}`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiKey}`
          }
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch session status: ${response.statusText}`);
        }

        const data = await response.json();
        currentStatus = data.status; // e.g. "verified", "rejected", "pending"
      } else {
        // Simulating completion of verification for development environments
        console.warn("REACT_APP_DEEPIDV_API_KEY is not defined. Simulating deepidv status check.");
        currentStatus = "verified";
      }

      setKycStatus(currentStatus);
      localStorage.setItem("deepidv_kyc_status", currentStatus);

      if (currentStatus === "verified") {
        if (onVerificationSuccess) {
          onVerificationSuccess();
        }
      } else if (currentStatus === "rejected") {
        setError("Verification was rejected. Please contact support or try again.");
      }
    } catch (err) {
      setError(err.message || "Failed to check verification status.");
    } finally {
      setLoading(false);
    }
  };

  const resetKyc = () => {
    localStorage.removeItem("deepidv_kyc_status");
    localStorage.removeItem("deepidv_kyc_session_id");
    setKycStatus("unverified");
    setSessionId(null);
    setEmail("");
    setError("");
  };

  return (
    <div className="kyc-container">
      <h2>KYC Verification</h2>
      <p>
        To comply with financial regulations and secure your account, please verify your identity using deepidv before adding or managing expenses.
      </p>

      {kycStatus === "unverified" && (
        <form onSubmit={handleStartVerification} className="kyc-form">
          <div className="kyc-form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>
          {error && <p className="kyc-error">{error}</p>}
          <button type="submit" className="kyc-btn" disabled={loading}>
            {loading ? "Starting..." : "Start deepidv Verification"}
          </button>
        </form>
      )}

      {kycStatus === "pending" && (
        <div>
          <p>Your verification session has been initialized.</p>
          <div className="kyc-status-badge pending">Pending Verification</div>
          {error && <p className="kyc-error">{error}</p>}
          <div className="kyc-actions">
            <button onClick={checkSessionStatus} className="kyc-btn" disabled={loading}>
              {loading ? "Checking..." : "I have completed verification"}
            </button>
            <button onClick={resetKyc} className="kyc-btn" style={{ backgroundColor: "#888" }}>
              Cancel & Start Over
            </button>
          </div>
        </div>
      )}

      {kycStatus === "verified" && (
        <div>
          <div className="kyc-status-badge verified">Verified</div>
          <p style={{ marginTop: "1rem", color: "#4caf50" }}>
            Thank you! Your identity is successfully verified. You can now access full features.
          </p>
          <div className="kyc-actions">
            <button onClick={resetKyc} className="kyc-btn" style={{ backgroundColor: "#888" }}>
              Reset Status (Testing)
            </button>
          </div>
        </div>
      )}

      {kycStatus === "rejected" && (
        <div>
          <div className="kyc-status-badge rejected">Rejected</div>
          <p style={{ marginTop: "1rem", color: "#ff6b6b" }}>
            {error || "Verification failed. Please try again with valid documents."}
          </p>
          <div className="kyc-actions">
            <button onClick={resetKyc} className="kyc-btn">
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default KycVerification;
