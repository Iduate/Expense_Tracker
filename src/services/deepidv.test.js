import { createSession, getSession, DeepidvError } from './deepidv';

describe('deepidv service', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    global.fetch = jest.fn();
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  test('createSession throws DeepidvError when API key is missing', async () => {
    delete process.env.REACT_APP_DEEPIDV_API_KEY;
    delete process.env.DEEPIDV_API_KEY;

    await expect(
      createSession({
        email: 'user@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
        phone: '+15192223333',
      })
    ).rejects.toThrow(DeepidvError);
  });

  test('createSession calls deepidv API endpoint with x-api-key header', async () => {
    process.env.REACT_APP_DEEPIDV_API_KEY = 'test_api_key_123';

    const mockResponse = {
      id: 'session_123',
      session_url: 'https://verify.deepidv.com/session_123',
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await createSession({
      email: 'jane@example.com',
      firstName: 'Jane',
      lastName: 'Doe',
      phone: '+15192223333',
      externalId: 'user_123',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.deepidv.com/v1/sessions',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'x-api-key': 'test_api_key_123',
          'content-type': 'application/json',
        },
      })
    );
    expect(result).toEqual(mockResponse);
  });

  test('getSession calls deepidv session status endpoint', async () => {
    process.env.REACT_APP_DEEPIDV_API_KEY = 'test_api_key_123';

    const mockResponse = {
      session_record: {
        id: 'session_123',
        status: 'VERIFIED',
      },
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await getSession('session_123');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.deepidv.com/v1/sessions/session_123',
      expect.objectContaining({
        method: 'GET',
        headers: {
          'x-api-key': 'test_api_key_123',
          'content-type': 'application/json',
        },
      })
    );
    expect(result).toEqual(mockResponse);
  });
});
