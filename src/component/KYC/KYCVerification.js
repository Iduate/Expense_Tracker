import React, { useState, useEffect, useCallback } from "react";
import { createSession, getSession } from "../../services/deepidv";
import Card from "../UI/Card";
import "./KYCVerification.css";

const STORAGE_KEY = "deepidv_kyc_session";

const KYCVerification = ({ onStatusChange }) => {
  const [kycStatus, setKycStatus] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.status || "UNVERIFIED";
      } catch (e) {
        return "UNVERIFIED";
      }
    }
    return "UNVERIFIED";
  });

  const [sessionId, setSessionId] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.sessionId || "";
      } catch (e) {
        return "";
      }
    }
    return "";
  });

  const [sessionUrl, setSessionUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "+15192223333",
  });

  // Helper to persist state
  const persistSession = (status, id, url = "") => {
    setKycStatus(status);
    setSessionId(id);
    if (url) setSessionUrl(url);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ status, sessionId: id, sessionUrl: url })
    );
    if (onStatusChange) {
      onStatusChange(status);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const startVerificationHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorInfo(null);

    try {
      const sessionResult = await createSession({
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        externalId: `user_${Date.now()}`,
      });

      persistSession("PENDING", sessionResult.id, sessionResult.session_url);
    } catch (err) {
      setErrorInfo({
        title: "deepidv Session Creation Failed",
        message: err.message || "Unable to initiate deepidv verification session.",
        nextAction: "Please check your credentials and internet connection, then try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkSessionStatus = useCallback(async () => {
    if (!sessionId) return;
    try {
      const response = await getSession(sessionId);
      const sessionRecord = response.session_record || response;
      const status = sessionRecord.status;

      if (status && status !== kycStatus) {
        persistSession(status, sessionId, sessionUrl);
      }
    } catch (err) {
      // Non-fatal error during polling
      console.error("deepidv status check error:", err.message);
    }
  }, [sessionId, kycStatus, sessionUrl]);

  // Polling hook for PENDING status
  useEffect(() => {
    let intervalId = null;
    if (kycStatus === "PENDING" && sessionId) {
      checkSessionStatus();
      intervalId = setInterval(checkSessionStatus, 3000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [kycStatus, sessionId, checkSessionStatus]);

  const resetVerificationHandler = () => {
    localStorage.removeItem(STORAGE_KEY);
    setKycStatus("UNVERIFIED");
    setSessionId("");
    setSessionUrl("");
    setErrorInfo(null);
    if (onStatusChange) {
      onStatusChange("UNVERIFIED");
    }
  };

  return (
    <Card className="kyc-container">
      <div className="kyc-header">
        <h2>deepidv KYC Identity Verification</h2>
        <span className={`kyc-badge kyc-badge--${kycStatus.toLowerCase()}`}>
          {kycStatus}
        </span>
      </div>

      {errorInfo && (
        <div className="kyc-error">
          <h4>{errorInfo.title}</h4>
          <p>{errorInfo.message}</p>
          <small>{errorInfo.nextAction}</small>
        </div>
      )}

      {kycStatus === "UNVERIFIED" && (
        <form onSubmit={startVerificationHandler} className="kyc-form">
          <p className="kyc-description">
            To fulfill regulatory requirements and secure your expense account, please complete identity verification via deepidv.
          </p>
          <div className="kyc-controls">
            <div className="kyc-control">
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                required
                value={formData.firstName}
                onChange={handleInputChange}
              />
            </div>
            <div className="kyc-control">
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                required
                value={formData.lastName}
                onChange={handleInputChange}
              />
            </div>
            <div className="kyc-control">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
            <div className="kyc-control">
              <label htmlFor="phone">Phone Number (E.164 format)</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                pattern="^\+[1-9]\d{9,14}$"
                title="Phone number must be in E.164 format (e.g. +15192223333)"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
          </div>
          <div className="kyc-actions">
            <button type="submit" disabled={loading}>
              {loading ? "Starting deepidv Verification..." : "Start deepidv Verification"}
            </button>
          </div>
        </form>
      )}

      {kycStatus === "PENDING" && (
        <div className="kyc-pending-box">
          <p className="kyc-description">
            Your deepidv identity verification session is currently pending.
          </p>
          {sessionUrl && (
            <div className="kyc-link-box">
              <a
                href={sessionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="kyc-button-link"
              >
                Open deepidv Verification Page
              </a>
            </div>
          )}
          <div className="kyc-actions">
            <button onClick={checkSessionStatus} type="button">
              Refresh Status
            </button>
            <button onClick={resetVerificationHandler} type="button" className="kyc-button-secondary">
              Cancel Session
            </button>
          </div>
        </div>
      )}

      {kycStatus === "VERIFIED" && (
        <div className="kyc-verified-box">
          <p className="kyc-description">
            Your identity has been successfully verified through deepidv. All features are fully unlocked.
          </p>
        </div>
      )}

      {kycStatus === "REJECTED" && (
        <div className="kyc-rejected-box">
          <h4>Verification Rejected</h4>
          <p className="kyc-description">
            We could not verify your identity with the provided document or selfie.
          </p>
          <p className="kyc-next-step">
            <strong>Next Action:</strong> Ensure your ID document is valid, clear, and unexpired, and retake the selfie in good lighting.
          </p>
          <button onClick={resetVerificationHandler} type="button">
            Retry deepidv Verification
          </button>
        </div>
      )}

      {kycStatus === "EXPIRED" && (
        <div className="kyc-expired-box">
          <h4>Verification Link Expired</h4>
          <p className="kyc-description">
            Your deepidv verification link has expired before completion.
          </p>
          <button onClick={resetVerificationHandler} type="button">
            Start New deepidv Session
          </button>
        </div>
      )}
    </Card>
  );
};

export default KYCVerification;
