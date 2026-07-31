import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Checkout from "./Checkout";
import * as deepidvService from "../../services/deepidvService";

describe("Checkout component with deepidv identity verification", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      REACT_APP_DEEPIDV_API_KEY: "test_deepidv_api_key",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  test("renders checkout form and requires identity verification before checkout", () => {
    render(<Checkout />);

    expect(
      screen.getByText(/checkout with deepidv identity verification/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId("verification-status")).toHaveTextContent(
      "deepidv verification required"
    );

    const completeBtn = screen.getByTestId("complete-checkout-btn");
    expect(completeBtn).toBeDisabled();
  });

  test("shows error when attempting verification without email", async () => {
    render(<Checkout />);

    const verifyBtn = screen.getByTestId("verify-identity-btn");
    fireEvent.click(verifyBtn);

    expect(
      await screen.findByText(/please enter your email for deepidv identity verification/i)
    ).toBeInTheDocument();
  });

  test("performs deepidv identity verification using test_deepidv_api_key credential and enables checkout", async () => {
    const createSessionSpy = jest
      .spyOn(deepidvService, "createVerificationSession")
      .mockResolvedValueOnce({ id: "sess_test123", status: "VERIFIED" });

    render(<Checkout />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);

    fireEvent.change(nameInput, { target: { value: "Jane Doe" } });
    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });

    const verifyBtn = screen.getByTestId("verify-identity-btn");
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(createSessionSpy).toHaveBeenCalledWith({
        email: "jane@example.com",
        externalId: expect.stringMatching(/^checkout_\d+$/),
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId("verification-status")).toHaveTextContent(
        "deepidv identity verified"
      );
    });

    const completeBtn = screen.getByTestId("complete-checkout-btn");
    expect(completeBtn).not.toBeDisabled();

    fireEvent.click(completeBtn);

    expect(
      await screen.findByTestId("checkout-success")
    ).toHaveTextContent(/checkout completed successfully/i);
  });

  test("shows error message if deepidv API key is missing", async () => {
    delete process.env.REACT_APP_DEEPIDV_API_KEY;
    delete process.env.DEEPIDV_API_KEY;

    render(<Checkout />);

    const emailInput = screen.getByLabelText(/email address/i);
    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });

    const verifyBtn = screen.getByTestId("verify-identity-btn");
    fireEvent.click(verifyBtn);

    expect(
      await screen.findByText(/deepidv API key is missing from environment variables/i)
    ).toBeInTheDocument();
  });
});
