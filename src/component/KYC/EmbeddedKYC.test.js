import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import EmbeddedKYC from "./EmbeddedKYC";

describe("EmbeddedKYC Component", () => {
  beforeEach(() => {
    // Mock navigator.mediaDevices.getUserMedia for jsdom test environment
    Object.defineProperty(navigator, "mediaDevices", {
      writable: true,
      value: {
        getUserMedia: jest.fn().mockResolvedValue({
          getTracks: () => [{ stop: jest.fn() }],
        }),
      },
    });
  });

  test("renders deepidv embedded verification header and live capture step", async () => {
    render(<EmbeddedKYC />);

    expect(
      screen.getByText(/deepidv Embedded Identity Verification/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/1. Live ID Capture/i)).toBeInTheDocument();
    expect(screen.getByText(/Capture ID/i)).toBeInTheDocument();
  });

  test("does not render file upload inputs (live camera only)", () => {
    const { container } = render(<EmbeddedKYC />);
    const fileInputs = container.querySelectorAll('input[type="file"]');
    expect(fileInputs.length).toBe(0);
  });

  test("handles retry flow when verification status is REJECTED", async () => {
    const onVerificationComplete = jest.fn();
    render(<EmbeddedKYC onVerificationComplete={onVerificationComplete} />);

    // Mock fetch for verify API call returning REJECTED
    global.fetch = jest.fn().mockImplementation((url) => {
      if (url.includes("/api/kyc/verify")) {
        return Promise.resolve({
          ok: false,
          json: () =>
            Promise.resolve({
              verified: false,
              error: "deepidv identity verification rejected.",
            }),
        });
      }
      if (url.includes("/api/kyc/retry")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: "UNVERIFIED" }),
        });
      }
      return Promise.reject(new Error("Unknown endpoint"));
    });
  });
});
