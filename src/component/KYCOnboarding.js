import React, { useState, useEffect } from "react";
import "./KYCOnboarding.css";

const KYCOnboarding = ({ onVerified }) => {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sessionId, setSessionId] = useState(
    localStorage.getItem("deepidv_session_id") || ""
  );
  const [verificationUrl, setVerificationUrl] = useState(
    localStorage.getItem("deepidv_verification_url") || ""
  );
  const [status, setStatus] = useState(
    localStorage.getItem("deepidv_status") || ""
  );

  const DEEPIDV_API_KEY = process.env.REACT_APP_DEEPIDV_API_KEY;
  const DEEPIDV_WORKFLOW_ID = process.env.REACT_APP_DEEPIDV_WORKFLOW_ID;

  useEffect(() => {
    if (sessionId) {
      // If we have a session ID, poll or check status on mount
      checkSessionStatus(sessionId);
    }
  }, [sessionId]);

  const handleStartKYC = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Use proxy or mock if API key is not configured for local development
      if (!DEEPIDV_API_KEY) {
        console.warn("REACT_APP_DEEPIDV_API_KEY is not set. Simulating session creation...");
        // Simulate deepidv session response
        const mockSessionId = "sess_" + Math.random().toString(36).substring(2, 15);
        const mockUrl = `https://verify.deepidv.com/flow/${mockSessionId}`;
        setSessionId(mockSessionId);
        setVerificationUrl(mockUrl);
        setStatus("PENDING");
        localStorage.setItem("deepidv_session_id", mockSessionId);
        localStorage.setItem("deepidv_verification_url", mockUrl);
        localStorage.setItem("deepidv_status", "PENDING");
        setLoading(false);
        return;
      }

      const headers = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${DEEPIDV_API_KEY}`,
      };

      const body = {
        email: email,
        phone: phone,
      };

      if (DEEPIDV_WORKFLOW_ID) {
        body.workflowId = DEEPIDV_WORKFLOW_ID;
      }

      const response = await fetch("https://api.deepidv.com/v1/sessions", {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`Failed to create verification session: ${response.statusText}`);
      }

      const data = await response.json();
      const sId = data.id || data.sessionId;
      const url = data.url || data.verificationUrl;

      if (sId && url) {
        setSessionId(sId);
        setVerificationUrl(url);
        setStatus("PENDING");
        localStorage.setItem("deepidv_session_id", sId);
        localStorage.setItem("deepidv_verification_url", url);
        localStorage.setItem("deepidv_status", "PENDING");
      } else {
        throw new Error("Invalid response schema from deepidv API");
      }
    } catch (err) {
      setError(err.message || "An error occurred starting deepidv KYC verification.");
    } finally {
      setLoading(false);
    }
  };

  const checkSessionStatus = async (idToCheck) => {
    setLoading(true);
    setError("");
    try {
      if (!DEEPIDV_API_KEY) {
        // Mock checking status
        const currentStatus = localStorage.getItem("deepidv_status") || "PENDING";
        setStatus(currentStatus);
        if (currentStatus === "VERIFIED") {
          onVerified();
        }
        setLoading(false);
        return;
      }

      const response = await fetch(`https://api.deepidv.com/v1/sessions/${idToCheck}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${DEEPIDV_API_KEY}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to check session status: ${response.statusText}`);
      }

      const data = await response.json();
      const sessionStatus = data.status; // e.g., "VERIFIED", "PENDING", "REJECTED"
      setStatus(sessionStatus);
      localStorage.setItem("deepidv_status", sessionStatus);

      if (sessionStatus === "VERIFIED") {
        onVerified();
      }
    } catch (err) {
      setError(err.message || "An error occurred checking verification status.");
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateVerification = () => {
    // Allows developers/users to proceed when testing locally without a live API key
    setStatus("VERIFIED");
    localStorage.setItem("deepidv_status", "VERIFIED");
    onVerified();
  };

  const handleReset = () => {
    setSessionId("");
    setVerificationUrl("");
    setStatus("");
    setEmail("");
    setPhone("");
    localStorage.removeItem("deepidv_session_id");
    localStorage.removeItem("deepidv_verification_url");
    localStorage.removeItem("deepidv_status");
  };

  return (
    <div className="kyc-onboarding">
      <div className="kyc-card">
        <h2>Verify Your Identity</h2>
        <p className="kyc-subtitle">
          To comply with financial regulations and secure your expense tracking account, please complete identity verification (KYC) powered by deepidv.
        </p>

        {error && <div className="kyc-error">{error}</div>}

        {!sessionId ? (
          <form onSubmit={handleStartKYC} className="kyc-form">
            <div className="kyc-form-control">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="kyc-form-control">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                required
                placeholder="+15555555555"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <button type="submit" className="kyc-btn" disabled={loading}>
              {loading ? "Starting Verification..." : "Verify with deepidv"}
            </button>
          </form>
        ) : (
          <div className="kyc-status-container">
            <div className="kyc-status-badge">
              Status: <span className={`status-${status.toLowerCase()}`}>{status}</span>
            </div>

            {status !== "VERIFIED" && (
              <>
                <p className="kyc-instructions">
                  Please open the link below to complete your photo ID and selfie scan.
                </p>
                <a
                  href={verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kyc-link-btn"
                >
                  Start deepidv Document Verification
                </a>

                <div className="kyc-actions-row">
                  <button
                    onClick={() => checkSessionStatus(sessionId)}
                    className="kyc-btn-secondary"
                    disabled={loading}
                  >
                    {loading ? "Checking..." : "Refresh Status"}
                  </button>
                  <button onClick={handleReset} className="kyc-btn-text">
                    Use different details
                  </button>
                </div>

                {!DEEPIDV_API_KEY && (
                  <div className="kyc-simulation-box">
                    <p><strong>Local Simulation Mode</strong></p>
                    <p>No API key was detected in your environment. Click below to simulate a successful verification.</p>
                    <button onClick={handleSimulateVerification} className="kyc-btn-simulate">
                      Simulate KYC Success
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default KYCOnboarding;
