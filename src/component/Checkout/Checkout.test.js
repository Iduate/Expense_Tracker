import { render, screen, waitFor } from "@testing-library/react";
import Checkout from "./Checkout";

describe("Checkout Component", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      writable: true,
      value: {
        getUserMedia: jest.fn().mockResolvedValue({
          getTracks: () => [{ stop: jest.fn() }],
        }),
      },
    });

    global.fetch = jest.fn().mockImplementation((url) => {
      if (url.includes("/api/kyc/status")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: "UNVERIFIED" }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  test("blocks checkout button when user is unverified", async () => {
    render(<Checkout items={[{ id: "1", title: "Item 1", amount: 10 }]} />);

    await waitFor(() => {
      const checkoutBtn = screen.getByRole("button", {
        name: /Checkout Locked/i,
      });
      expect(checkoutBtn).toBeDisabled();
    });

    expect(screen.getByText(/Checkout Locked:/i)).toBeInTheDocument();
  });
});
