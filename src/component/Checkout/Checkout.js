import React, { useState, useEffect, useCallback } from "react";
import EmbeddedKYC from "../KYC/EmbeddedKYC";
import "./Checkout.css";

const Checkout = ({ items = [] }) => {
  const userId = "default_user";
  const [verificationStatus, setVerificationStatus] = useState("UNVERIFIED");
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch authoritative verification status from backend server
  const fetchVerificationStatus = useCallback(async () => {
    try {
      const response = await fetch(`/api/kyc/status?userId=${userId}`);
      if (response.ok) {
        const data = await response.json();
        setVerificationStatus(data.status || "UNVERIFIED");
      }
    } catch (err) {
      console.error("Failed to fetch KYC status:", err);
    }
  }, [userId]);

  useEffect(() => {
    fetchVerificationStatus();
  }, [fetchVerificationStatus]);

  const handleVerificationComplete = (newStatus) => {
    setVerificationStatus(newStatus);
    setCheckoutMessage("");
  };

  const handleCompleteCheckout = async () => {
    setCheckoutMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          items,
        }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok && data.success) {
        setOrderConfirmed(true);
        setOrderId(data.orderId);
      } else {
        // Server rejected checkout attempt due to unverified status or error
        setCheckoutMessage(
          data.error || "Checkout blocked. Identity verification with deepidv is required."
        );
        if (data.currentStatus) {
          setVerificationStatus(data.currentStatus);
        }
      }
    } catch (err) {
      setIsLoading(false);
      setCheckoutMessage("Checkout service error. Please verify your connection.");
    }
  };

  const totalAmount = items.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);

  return (
    <div className="checkout-card">
      <div className="checkout-header">
        <h2>Checkout & Payment</h2>
        <span className={`verification-status-pill ${verificationStatus.toLowerCase()}`}>
          KYC: {verificationStatus}
        </span>
      </div>

      {orderConfirmed ? (
        <div className="order-success-box">
          <h3>Order Confirmed!</h3>
          <p>Thank you for your purchase. Order ID: <strong>{orderId}</strong></p>
          <p>Your identity was successfully verified with deepidv.</p>
        </div>
      ) : (
        <div>
          <div className="checkout-summary">
            <h4>Order Summary</h4>
            {items.map((item, index) => (
              <div key={item.id || index} className="summary-row">
                <span>{item.title || "Expense Item"}</span>
                <span>${Number(item.amount).toFixed(2)}</span>
              </div>
            ))}
            <div className="summary-row total">
              <span>Total Amount</span>
              <span>${totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Checkout Gate Status Banner */}
          {verificationStatus !== "VERIFIED" ? (
            <div className="checkout-gate-banner">
              🔒 <strong>Checkout Locked:</strong> You must complete live camera identity verification with deepidv before completing checkout.
            </div>
          ) : (
            <div className="checkout-gate-banner verified">
              ✅ <strong>Identity Verified:</strong> Your identity has been verified with deepidv. You may proceed to complete checkout.
            </div>
          )}

          {checkoutMessage && (
            <div style={{ color: "#ff8a80", marginBottom: "16px", textAlign: "center" }}>
              {checkoutMessage}
            </div>
          )}

          {/* Embedded deepidv KYC Verification Flow */}
          {verificationStatus !== "VERIFIED" && (
            <EmbeddedKYC
              userId={userId}
              onVerificationComplete={handleVerificationComplete}
            />
          )}

          {/* Authoritative Gated Checkout Action */}
          <button
            className="checkout-btn"
            onClick={handleCompleteCheckout}
            disabled={verificationStatus !== "VERIFIED" || isLoading}
          >
            {isLoading
              ? "Processing Order..."
              : verificationStatus === "VERIFIED"
              ? "Complete Checkout"
              : "Checkout Locked (Verification Required)"}
          </button>
        </div>
      )}
    </div>
  );
};

export default Checkout;
