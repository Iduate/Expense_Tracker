import { createKycSession, getKycSessionStatus } from './deepidvService';

describe('deepidvService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('createKycSession calls /v1/sessions POST endpoint with correct headers and body', async () => {
    const mockSession = { id: 'test_session_123', status: 'PENDING', verification_url: 'https://verify.deepidv.com/123' };
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockSession,
    });

    const applicantData = { email: 'user@example.com', phone: '+15550199' };
    const result = await createKycSession(applicantData);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/sessions'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(applicantData),
      })
    );
    expect(result).toEqual(mockSession);
  });

  test('getKycSessionStatus calls /v1/sessions/:id GET endpoint', async () => {
    const mockSession = { id: 'test_session_123', status: 'VERIFIED' };
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockSession,
    });

    const result = await getKycSessionStatus('test_session_123');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/sessions/test_session_123'),
      expect.objectContaining({
        method: 'GET',
      })
    );
    expect(result).toEqual(mockSession);
  });
});
