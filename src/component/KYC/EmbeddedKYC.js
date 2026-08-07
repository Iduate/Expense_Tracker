import React, { useState, useRef, useEffect, useCallback } from "react";
import "./EmbeddedKYC.css";

const EmbeddedKYC = ({ onVerificationComplete, userId = "default_user" }) => {
  const [step, setStep] = useState("ID_CAPTURE"); // ID_CAPTURE, ID_PREVIEW, SELFIE_CAPTURE, SELFIE_PREVIEW, VERIFYING, RESULT
  const [idImage, setIdImage] = useState(null);
  const [selfieImage, setSelfieImage] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState("UNVERIFIED"); // UNVERIFIED, PENDING, VERIFIED, REJECTED
  const [statusMessage, setStatusMessage] = useState("");
  const [cameraError, setCameraError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Stop camera media stream helper
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  // Start live camera stream
  const startCamera = useCallback(async (facingMode = "user") => {
    stopCamera();
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API is not supported by your browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError(
        "Camera access is required for live ID and selfie capture. Please grant camera permission in your browser."
      );
    }
  }, [stopCamera]);

  // Handle camera start when changing capture steps
  useEffect(() => {
    if (step === "ID_CAPTURE") {
      startCamera("environment");
    } else if (step === "SELFIE_CAPTURE") {
      startCamera("user");
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, startCamera, stopCamera]);

  // Capture current video frame onto canvas
  const captureFrame = () => {
    if (!videoRef.current) return null;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  };

  const handleCaptureId = () => {
    const dataUrl = captureFrame();
    if (dataUrl) {
      setIdImage(dataUrl);
      setStep("ID_PREVIEW");
      stopCamera();
    }
  };

  const handleCaptureSelfie = () => {
    const dataUrl = captureFrame();
    if (dataUrl) {
      setSelfieImage(dataUrl);
      setStep("SELFIE_PREVIEW");
      stopCamera();
    }
  };

  const submitVerification = async () => {
    if (!idImage || !selfieImage) return;

    setStep("VERIFYING");
    setIsLoading(true);
    setStatusMessage("Verifying identity with deepidv...");

    try {
      const response = await fetch("/api/kyc/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          idImage,
          selfieImage,
        }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok && data.verified) {
        setVerificationStatus("VERIFIED");
        setStatusMessage(data.message || "deepidv identity verification successful.");
        setStep("RESULT");
        if (onVerificationComplete) {
          onVerificationComplete("VERIFIED");
        }
      } else {
        setVerificationStatus("REJECTED");
        setStatusMessage(
          data.error || data.message || "deepidv verification failed. Document and selfie mismatch or invalid format."
        );
        setStep("RESULT");
        if (onVerificationComplete) {
          onVerificationComplete("REJECTED");
        }
      }
    } catch (err) {
      console.error("KYC verification request error:", err);
      setIsLoading(false);
      setVerificationStatus("REJECTED");
      setStatusMessage("Failed to reach deepidv verification service. Please try again.");
      setStep("RESULT");
      if (onVerificationComplete) {
        onVerificationComplete("REJECTED");
      }
    }
  };

  const handleRetry = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/kyc/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
    } catch (err) {
      console.error("Retry reset error:", err);
    } finally {
      setIsLoading(false);
      setIdImage(null);
      setSelfieImage(null);
      setVerificationStatus("UNVERIFIED");
      setStatusMessage("");
      setStep("ID_CAPTURE");
    }
  };

  return (
    <div className="kyc-container">
      <div className="kyc-header">
        <h3>deepidv Embedded Identity Verification</h3>
        <p>Live camera capture is required for secure ID and selfie verification</p>
      </div>

      <div className="kyc-steps-indicator">
        <span
          className={`step-badge ${
            step === "ID_CAPTURE" || step === "ID_PREVIEW" ? "active" : idImage ? "completed" : ""
          }`}
        >
          1. Live ID Capture
        </span>
        <span
          className={`step-badge ${
            step === "SELFIE_CAPTURE" || step === "SELFIE_PREVIEW" ? "active" : selfieImage ? "completed" : ""
          }`}
        >
          2. Live Selfie
        </span>
        <span className={`step-badge ${step === "RESULT" ? "active" : ""}`}>
          3. Result
        </span>
      </div>

      {cameraError && (
        <div className="camera-error-box">
          <p>{cameraError}</p>
          <button className="kyc-btn kyc-btn-secondary" onClick={() => startCamera("user")}>
            Retry Camera Access
          </button>
        </div>
      )}

      {/* STEP 1: Live ID Capture */}
      {step === "ID_CAPTURE" && (
        <div>
          <div className="camera-wrapper">
            <video ref={videoRef} className="camera-video" autoPlay playsInline muted />
            <div className="camera-overlay">
              <div className="overlay-id-card">
                <span className="overlay-label">Position ID Card Here</span>
              </div>
            </div>
          </div>
          <div className="kyc-actions">
            <button className="kyc-btn" onClick={handleCaptureId} disabled={!!cameraError}>
              Capture ID
            </button>
          </div>
        </div>
      )}

      {/* STEP 1 PREVIEW: Preview ID */}
      {step === "ID_PREVIEW" && (
        <div>
          <div className="preview-wrapper">
            <img src={idImage} alt="Captured ID Preview" className="preview-image" />
          </div>
          <div className="kyc-actions">
            <button className="kyc-btn kyc-btn-secondary" onClick={() => setStep("ID_CAPTURE")}>
              Retake ID
            </button>
            <button className="kyc-btn" onClick={() => setStep("SELFIE_CAPTURE")}>
              Next: Capture Selfie
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Live Selfie Capture */}
      {step === "SELFIE_CAPTURE" && (
        <div>
          <div className="camera-wrapper">
            <video ref={videoRef} className="camera-video" autoPlay playsInline muted />
            <div className="camera-overlay">
              <div className="overlay-selfie-oval">
                <span className="overlay-label">Align Face Here</span>
              </div>
            </div>
          </div>
          <div className="kyc-actions">
            <button className="kyc-btn kyc-btn-secondary" onClick={() => setStep("ID_PREVIEW")}>
              Back to ID
            </button>
            <button className="kyc-btn" onClick={handleCaptureSelfie} disabled={!!cameraError}>
              Capture Selfie
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 PREVIEW: Preview Selfie */}
      {step === "SELFIE_PREVIEW" && (
        <div>
          <div className="preview-wrapper">
            <img src={selfieImage} alt="Captured Selfie Preview" className="preview-image" />
          </div>
          <div className="kyc-actions">
            <button className="kyc-btn kyc-btn-secondary" onClick={() => setStep("SELFIE_CAPTURE")}>
              Retake Selfie
            </button>
            <button className="kyc-btn" onClick={submitVerification} disabled={isLoading}>
              {isLoading ? "Submitting..." : "Submit Verification"}
            </button>
          </div>
        </div>
      )}

      {/* VERIFYING LOADING STATE */}
      {step === "VERIFYING" && (
        <div className="kyc-status-card pending">
          <h4>deepidv Verification in Progress</h4>
          <p>{statusMessage}</p>
        </div>
      )}

      {/* STEP 3: RESULT STATE */}
      {step === "RESULT" && (
        <div>
          {verificationStatus === "VERIFIED" && (
            <div className="kyc-status-card verified">
              <h4>Identity VERIFIED</h4>
              <p>{statusMessage}</p>
            </div>
          )}

          {verificationStatus === "REJECTED" && (
            <div className="kyc-status-card rejected">
              <h4>Identity Verification REJECTED</h4>
              <p>{statusMessage}</p>
              <div className="kyc-actions" style={{ marginTop: "20px" }}>
                <button className="kyc-btn kyc-btn-danger" onClick={handleRetry} disabled={isLoading}>
                  {isLoading ? "Resetting..." : "Retry Verification"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmbeddedKYC;
