import React, { useState } from "react";
import "./Checkout.css";
import { createSession, getSession } from "../../services/deepidv";

function Checkout({ items, onClose, onCheckoutSuccess }) {
  const [step, setStep] = useState("USER_INFO"); // USER_INFO, IDENTITY_VERIFICATION, PAYMENT
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  });

  const [verificationSession, setVerificationSession] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState("UNINITIATED"); // UNINITIATED, PENDING, VERIFIED, REJECTED, EXPIRED
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const totalAmount = items
    .reduce((sum, item) => sum + Number(item.amount), 0)
    .toFixed(2);

  const inputChangeHandler = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Step 1 -> Step 2: Move to Identity Verification Step immediately before checkout/payment
  const proceedToVerificationHandler = async (e) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone) {
      setErrorMessage("Please fill in all personal details to proceed.");
      return;
    }
    setErrorMessage(null);
    setStep("IDENTITY_VERIFICATION");

    // Automatically initiate deepidv verification session if not started yet
    if (verificationStatus === "UNINITIATED") {
      await initiateVerificationSession();
    }
  };

  // Initiate deepidv verification session
  const initiateVerificationSession = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const sessionData = await createSession({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        externalId: `checkout-${Date.now()}`,
      });

      setVerificationSession(sessionData);
      // Set initial verification status
      const initialStatus = sessionData.status || "PENDING";
      setVerificationStatus(initialStatus);
    } catch (err) {
      setErrorMessage(
        err.message || "Failed to initiate deepidv identity verification. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Check verification status from deepidv
  const checkVerificationStatusHandler = async () => {
    if (!verificationSession || !verificationSession.id) {
      setErrorMessage("No active verification session found. Please initiate verification.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getSession(verificationSession.id);
      const sessionRecord = res.session_record || res;
      const status = sessionRecord.status || "PENDING";

      setVerificationStatus(status);
    } catch (err) {
      setErrorMessage(
        err.message || "Failed to check deepidv verification status. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Complete Payment - Only permitted when verificationStatus is VERIFIED
  const submitPaymentHandler = (e) => {
    e.preventDefault();
    if (verificationStatus !== "VERIFIED") {
      setErrorMessage("Identity verification is required before processing payment.");
      return;
    }

    // Payment processing logic
    if (onCheckoutSuccess) {
      onCheckoutSuccess();
    }
    alert("Checkout completed successfully! Your identity has been verified via deepidv.");
    onClose();
  };

  const getStatusBadgeClass = () => {
    switch (verificationStatus) {
      case "VERIFIED":
        return "status-verified";
      case "PENDING":
        return "status-pending";
      case "REJECTED":
        return "status-rejected";
      case "EXPIRED":
        return "status-expired";
      default:
        return "status-uninitiated";
    }
  };

  return (
    <div className="checkout-overlay">
      <div className="checkout-modal">
        <h2>Checkout & Payment</h2>

        <div className="checkout-summary">
          <div className="checkout-summary-row">
            <span>Total Items:</span>
            <span>{items.length}</span>
          </div>
          <div className="checkout-summary-row checkout-summary-total">
            <span>Total Amount:</span>
            <span>${totalAmount}</span>
          </div>
        </div>

        {errorMessage && (
          <div className="verification-error">
            <h4>Error</h4>
            <p>{errorMessage}</p>
          </div>
        )}

        {step === "USER_INFO" && (
          <form onSubmit={proceedToVerificationHandler} className="checkout-step">
            <h3>Step 1: Contact Details</h3>
            <div className="checkout-form-group">
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={inputChangeHandler}
                required
              />
            </div>
            <div className="checkout-form-group">
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={inputChangeHandler}
                required
              />
            </div>
            <div className="checkout-form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={inputChangeHandler}
                required
              />
            </div>
            <div className="checkout-form-group">
              <label htmlFor="phone">Phone Number (E.164 format, e.g. +15192223333)</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={inputChangeHandler}
                placeholder="+15192223333"
                required
              />
            </div>

            <div className="checkout-actions">
              <button
                type="button"
                className="checkout-btn checkout-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="checkout-btn">
                Proceed to Identity Verification
              </button>
            </div>
          </form>
        )}

        {step === "IDENTITY_VERIFICATION" && (
          <div className="checkout-step">
            <h3>Step 2: deepidv Identity Verification</h3>
            <p>Identity verification is required immediately before completing your checkout.</p>

            <div className="verification-box">
              <div>
                <strong>Verification Status:</strong>
                <span className={`verification-status ${getStatusBadgeClass()}`}>
                  {verificationStatus}
                </span>
              </div>

              {verificationStatus === "PENDING" && verificationSession && (
                <div className="verification-details">
                  <p>
                    Your deepidv identity verification session is active. Please complete
                    verification via the session link below:
                  </p>
                  {verificationSession.session_url && (
                    <p>
                      <a
                        href={verificationSession.session_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#a892ee", textDecoration: "underline" }}
                      >
                        Open deepidv Verification Link
                      </a>
                    </p>
                  )}
                  <p>Once completed, click below to verify your status.</p>
                </div>
              )}

              {verificationStatus === "VERIFIED" && (
                <div className="verification-details" style={{ color: "#34d399" }}>
                  <p>Identity successfully verified with deepidv. You may proceed to payment.</p>
                </div>
              )}

              {verificationStatus === "REJECTED" && (
                <div className="verification-error">
                  <h4>Identity Verification Failed</h4>
                  <p>Cause: Your verification was not approved by deepidv.</p>
                  <p>Next Action: Please retry verification or contact support for assistance.</p>
                </div>
              )}

              {verificationStatus === "EXPIRED" && (
                <div className="verification-error">
                  <h4>Verification Link Expired</h4>
                  <p>Cause: Your verification session has expired.</p>
                  <p>Next Action: Start a new verification session to continue checkout.</p>
                </div>
              )}
            </div>

            <div className="checkout-actions">
              <button
                type="button"
                className="checkout-btn checkout-btn-secondary"
                onClick={() => setStep("USER_INFO")}
              >
                Back
              </button>

              {verificationStatus === "UNINITIATED" ||
              verificationStatus === "REJECTED" ||
              verificationStatus === "EXPIRED" ? (
                <button
                  type="button"
                  className="checkout-btn"
                  onClick={initiateVerificationSession}
                  disabled={isLoading}
                >
                  {isLoading ? "Initiating..." : "Start deepidv Verification"}
                </button>
              ) : verificationStatus === "PENDING" ? (
                <button
                  type="button"
                  className="checkout-btn"
                  onClick={checkVerificationStatusHandler}
                  disabled={isLoading}
                >
                  {isLoading ? "Checking Status..." : "Check Verification Status"}
                </button>
              ) : (
                <button
                  type="button"
                  className="checkout-btn"
                  onClick={() => setStep("PAYMENT")}
                >
                  Proceed to Payment
                </button>
              )}
            </div>
          </div>
        )}

        {step === "PAYMENT" && (
          <form onSubmit={submitPaymentHandler} className="checkout-step">
            <h3>Step 3: Payment</h3>
            {verificationStatus !== "VERIFIED" ? (
              <div className="verification-error">
                <h4>Verification Required</h4>
                <p>Identity verification must be completed prior to payment.</p>
              </div>
            ) : (
              <>
                <p style={{ color: "#34d399", fontSize: "0.9rem" }}>
                  Identity verified via deepidv session: {verificationSession?.id}
                </p>
                <div className="checkout-form-group">
                  <label htmlFor="cardNumber">Card Number</label>
                  <input
                    type="text"
                    id="cardNumber"
                    name="cardNumber"
                    value={formData.cardNumber}
                    onChange={inputChangeHandler}
                    placeholder="4111 1111 1111 1111"
                    required
                  />
                </div>
                <div className="checkout-form-group">
                  <label htmlFor="expiryDate">Expiry Date</label>
                  <input
                    type="text"
                    id="expiryDate"
                    name="expiryDate"
                    value={formData.expiryDate}
                    onChange={inputChangeHandler}
                    placeholder="MM/YY"
                    required
                  />
                </div>
                <div className="checkout-form-group">
                  <label htmlFor="cvv">CVV</label>
                  <input
                    type="text"
                    id="cvv"
                    name="cvv"
                    value={formData.cvv}
                    onChange={inputChangeHandler}
                    placeholder="123"
                    required
                  />
                </div>
              </>
            )}

            <div className="checkout-actions">
              <button
                type="button"
                className="checkout-btn checkout-btn-secondary"
                onClick={() => setStep("IDENTITY_VERIFICATION")}
              >
                Back
              </button>
              <button
                type="submit"
                className="checkout-btn"
                disabled={verificationStatus !== "VERIFIED" || isLoading}
              >
                Complete Payment (${totalAmount})
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default Checkout;
