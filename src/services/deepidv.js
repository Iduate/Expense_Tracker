const API_URL =
  process.env.REACT_APP_DEEPIDV_API_URL ||
  process.env.DEEPIDV_API_URL ||
  "https://api.deepidv.com";

export class DeepidvError extends Error {
  constructor(message, status, hints) {
    super(message);
    this.name = "DeepidvError";
    this.status = status;
    this.hints = hints;
  }
}

function getApiKey() {
  return (
    process.env.REACT_APP_DEEPIDV_API_KEY ||
    process.env.DEEPIDV_API_KEY ||
    ""
  );
}

async function request(path, options = {}) {
  const apiKey = getApiKey();
  const headers = {
    "x-api-key": apiKey,
    "content-type": "application/json",
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new DeepidvError(
      body.error || body.message || `deepidv request failed (${response.status})`,
      response.status,
      body.hints
    );
  }

  return response.json();
}

/**
 * Initiates a deepidv verification session prior to checkout.
 */
export async function createSession(applicantData) {
  const payload = {
    email: applicantData.email,
    firstName: applicantData.firstName,
    lastName: applicantData.lastName,
    phone: applicantData.phone,
    externalId: applicantData.externalId,
    workflowId: applicantData.workflowId || process.env.REACT_APP_DEEPIDV_WORKFLOW_ID || process.env.DEEPIDV_WORKFLOW_ID,
    redirectUrl: applicantData.redirectUrl || `${window.location.origin}/checkout`,
    sendEmailInvite: false,
    sendPhoneInvite: false,
  };

  return request("/v1/sessions", {
    method: "POST",
    body: payload,
  });
}

/**
 * Fetches identity-verification session details from deepidv to check status.
 */
export async function getSession(sessionId) {
  if (!sessionId) {
    throw new Error("sessionId is required to fetch deepidv session status.");
  }
  return request(`/v1/sessions/${sessionId}`, {
    method: "GET",
  });
}
