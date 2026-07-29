const DEEPIDV_API_URL =
  process.env.REACT_APP_DEEPIDV_API_URL || "https://api.deepidv.com";

const getApiKey = () => process.env.REACT_APP_DEEPIDV_API_KEY || "";

/**
 * Creates a deepidv KYC verification session.
 * @param {Object} applicantData - Information for the verification session.
 * @returns {Promise<Object>} Session object containing session id, status, and verification url.
 */
export async function createKycSession(applicantData = {}) {
  const apiKey = getApiKey();
  const response = await fetch(`${DEEPIDV_API_URL}/v1/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(applicantData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create deepidv KYC session (${response.status})`
    );
  }

  return await response.json();
}

/**
 * Fetches status of a deepidv KYC verification session.
 * @param {string} sessionId - ID of the session to check.
 * @returns {Promise<Object>} Session record containing verification status.
 */
export async function getKycSessionStatus(sessionId) {
  if (!sessionId) {
    throw new Error("Session ID is required to fetch deepidv KYC status");
  }

  const apiKey = getApiKey();
  const response = await fetch(`${DEEPIDV_API_URL}/v1/sessions/${sessionId}`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch deepidv KYC status (${response.status})`
    );
  }

  return await response.json();
}
