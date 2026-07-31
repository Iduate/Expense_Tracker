const DEEPIDV_API_BASE_URL = process.env.REACT_APP_DEEPIDV_BASE_URL || 'https://api.deepidv.com';

export const getDeepidvApiKey = () => {
  return process.env.REACT_APP_DEEPIDV_API_KEY || process.env.DEEPIDV_API_KEY || '';
};

export const createVerificationSession = async (applicantData) => {
  const apiKey = getDeepidvApiKey();
  if (!apiKey) {
    throw new Error('deepidv API key is missing. Please set REACT_APP_DEEPIDV_API_KEY environment variable.');
  }

  const response = await fetch(`${DEEPIDV_API_BASE_URL}/v1/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({
      email: applicantData.email,
      phone: applicantData.phone || '',
      external_id: applicantData.externalId || `checkout_${Date.now()}`,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `deepidv verification session creation failed with status ${response.status}`);
  }

  return response.json();
};

export const fetchVerificationSession = async (sessionId) => {
  const apiKey = getDeepidvApiKey();
  if (!apiKey) {
    throw new Error('deepidv API key is missing. Please set REACT_APP_DEEPIDV_API_KEY environment variable.');
  }

  const response = await fetch(`${DEEPIDV_API_BASE_URL}/v1/sessions/${sessionId}`, {
    method: 'GET',
    headers: {
      'x-api-key': apiKey,
    },
  });

  if (!response.ok) {
    throw new Error('failed to fetch deepidv verification session status');
  }

  return response.json();
};
