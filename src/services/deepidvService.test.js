import {
  getDeepidvApiKey,
  createVerificationSession,
  fetchVerificationSession,
} from "./deepidvService";

describe("deepidvService", () => {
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

  test("reads deepidv API key from REACT_APP_DEEPIDV_API_KEY environment variable", () => {
    process.env.REACT_APP_DEEPIDV_API_KEY = "test_deepidv_api_key";
    expect(getDeepidvApiKey()).toBe("test_deepidv_api_key");
  });

  test("reads deepidv API key from DEEPIDV_API_KEY environment variable if REACT_APP_DEEPIDV_API_KEY is unset", () => {
    delete process.env.REACT_APP_DEEPIDV_API_KEY;
    process.env.DEEPIDV_API_KEY = "test_deepidv_api_key";
    expect(getDeepidvApiKey()).toBe("test_deepidv_api_key");
  });

  test("createVerificationSession throws error if API key is missing", async () => {
    delete process.env.REACT_APP_DEEPIDV_API_KEY;
    delete process.env.DEEPIDV_API_KEY;

    await expect(
      createVerificationSession({ email: "user@example.com" })
    ).rejects.toThrow("deepidv API key is missing");
  });

  test("createVerificationSession sends request with x-api-key header and returns session", async () => {
    process.env.REACT_APP_DEEPIDV_API_KEY = "test_deepidv_api_key";

    const mockSession = { id: "sess_123", status: "PENDING" };
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValueOnce(mockSession),
    });

    const result = await createVerificationSession({
      email: "test@example.com",
      phone: "+1234567890",
      externalId: "checkout_999",
    });

    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.deepidv.com/v1/sessions",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "test_deepidv_api_key",
        },
        body: JSON.stringify({
          email: "test@example.com",
          phone: "+1234567890",
          external_id: "checkout_999",
        }),
      })
    );

    expect(result).toEqual(mockSession);
  });

  test("fetchVerificationSession sends GET request with x-api-key header", async () => {
    process.env.REACT_APP_DEEPIDV_API_KEY = "test_deepidv_api_key";

    const mockSession = { id: "sess_123", status: "VERIFIED" };
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValueOnce(mockSession),
    });

    const result = await fetchVerificationSession("sess_123");

    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.deepidv.com/v1/sessions/sess_123",
      expect.objectContaining({
        method: "GET",
        headers: {
          "x-api-key": "test_deepidv_api_key",
        },
      })
    );

    expect(result).toEqual(mockSession);
  });
});
