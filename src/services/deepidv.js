const API_URL =
  process.env.REACT_APP_DEEPIDV_API_URL ||
  process.env.DEEPIDV_API_URL ||
  "https://api.deepidv.com";

const getApiKey = () => {
  return (
    process.env.REACT_APP_DEEPIDV_API_KEY ||
    process.env.DEEPIDV_API_KEY ||
    ""
  );
};

export class DeepidvError extends Error {
  constructor(message, status, hints = []) {
    super(message);
    this.name = "DeepidvError";
    this.status = status;
    this.hints = hints;
  }
}

/**
 * Creates a deepidv identity verification session.
 * Uses environment variables for deepidv credentials. Never hardcodes secrets.
 */
export async function createSession(input) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new DeepidvError(
      "deepidv API key is missing. Set REACT_APP_DEEPIDV_API_KEY or DEEPIDV_API_KEY.",
      401
    );
  }

  const payload = {
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone,
    externalId: input.externalId,
    sendEmailInvite: false,
    sendPhoneInvite: false,
  };

  if (input.workflowId || process.env.REACT_APP_DEEPIDV_WORKFLOW_ID) {
    payload.workflowId =
      input.workflowId || process.env.REACT_APP_DEEPIDV_WORKFLOW_ID;
  }

  if (input.redirectUrl) {
    payload.redirectUrl = input.redirectUrl;
  }

  const response = await fetch(`${API_URL}/v1/sessions`, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new DeepidvError(
      errorBody.error ||
        errorBody.message ||
        `deepidv request failed (${response.status})`,
      response.status,
      errorBody.hints || []
    );
  }

  return await response.json();
}

/**
 * Fetches status for a deepidv identity verification session.
 */
export async function getSession(sessionId) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new DeepidvError(
      "deepidv API key is missing. Set REACT_APP_DEEPIDV_API_KEY or DEEPIDV_API_KEY.",
      401
    );
  }

  const response = await fetch(`${API_URL}/v1/sessions/${sessionId}`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
      "content-type": "application/json",
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new DeepidvError(
      errorBody.error ||
        errorBody.message ||
        `deepidv request failed (${response.status})`,
      response.status,
      errorBody.hints || []
    );
  }

  return await response.json();
}
