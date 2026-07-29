import React, { useState } from "react";
import Card from "../UI/Card";
import { createKycSession, getKycSessionStatus } from "../../services/deepidvService";
import "./KycVerification.css";

const KycVerification = () => {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const startVerificationHandler = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const sessionData = await createKycSession({
        email,
        phone,
      });
      setSession(sessionData);
    } catch (err) {
      setError(err.message || "Failed to start deepidv KYC verification.");
    } finally {
      setLoading(false);
    }
  };

  const checkStatusHandler = async () => {
    if (!session || !session.id) return;
    setLoading(true);
    setError(null);

    try {
      const updatedSession = await getKycSessionStatus(session.id);
      setSession(updatedSession);
    } catch (err) {
      setError(err.message || "Failed to refresh deepidv KYC status.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case "verified":
      case "approved":
        return "verified";
      case "rejected":
      case "failed":
        return "rejected";
      default:
        return "pending";
    }
  };

  return (
    <Card className="kyc-verification">
      <h2>deepidv KYC Identity Verification</h2>
      {!session ? (
        <form onSubmit={startVerificationHandler}>
          <div className="kyc-verification__controls">
            <div className="kyc-verification__control">
              <label htmlFor="kyc-email">Email Address</label>
              <input
                id="kyc-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="user@example.com"
              />
            </div>
            <div className="kyc-verification__control">
              <label htmlFor="kyc-phone">Phone Number</label>
              <input
                id="kyc-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+15550199"
              />
            </div>
          </div>
          <div className="kyc-verification__actions">
            <button type="submit" disabled={loading}>
              {loading ? "Starting..." : "Start deepidv KYC Verification"}
            </button>
          </div>
        </form>
      ) : (
        <div className="kyc-verification__status">
          <p>
            Session ID: <strong>{session.id}</strong>
          </p>
          <p>
            Status:{" "}
            <span
              className={`kyc-verification__status-badge ${getStatusClass(
                session.status
              )}`}
            >
              {session.status || "PENDING"}
            </span>
          </p>
          {session.verification_url && (
            <div className="kyc-verification__link">
              <a
                href={session.verification_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Complete deepidv KYC Verification
              </a>
            </div>
          )}
          <div className="kyc-verification__actions" style={{ marginTop: "1rem" }}>
            <button type="button" onClick={checkStatusHandler} disabled={loading}>
              {loading ? "Refreshing..." : "Check Verification Status"}
            </button>
            <button
              type="button"
              onClick={() => setSession(null)}
              disabled={loading}
            >
              Start New Verification
            </button>
          </div>
        </div>
      )}
      {error && <p className="kyc-verification__error">{error}</p>}
    </Card>
  );
};

export default KycVerification;
