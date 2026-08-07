import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import App from "./App";
import * as deepidvService from "./services/deepidv";

jest.mock("./services/deepidv");

describe("Expense Tracker with deepidv Identity Verification Checkout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders expense items and proceed to checkout button", () => {
    render(<App />);
    expect(screen.getByText("Toilet Paper")).toBeInTheDocument();
    expect(screen.getByText("Proceed to Checkout")).toBeInTheDocument();
  });

  test("opens checkout modal and initiates deepidv identity verification before payment", async () => {
    deepidvService.createSession.mockResolvedValueOnce({
      id: "test-session-123",
      session_url: "https://verify.deepidv.com/s/test-session-123",
      status: "PENDING",
    });

    render(<App />);

    // Click Proceed to Checkout
    fireEvent.click(screen.getByText("Proceed to Checkout"));

    expect(screen.getByText("Checkout & Payment")).toBeInTheDocument();
    expect(screen.getByText("Step 1: Contact Details")).toBeInTheDocument();

    // Fill contact information
    fireEvent.change(screen.getByLabelText(/first name/i), {
      target: { value: "Jane" },
    });
    fireEvent.change(screen.getByLabelText(/last name/i), {
      target: { value: "Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "jane.doe@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "+15192223333" },
    });

    // Proceed to Identity Verification step
    await act(async () => {
      fireEvent.click(screen.getByText("Proceed to Identity Verification"));
    });

    expect(screen.getByText("Step 2: deepidv Identity Verification")).toBeInTheDocument();

    // Verify deepidv session creation was called with user details
    await waitFor(() => {
      expect(deepidvService.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: "Jane",
          lastName: "Doe",
          email: "jane.doe@example.com",
          phone: "+15192223333",
        })
      );
    });

    // Verification status is PENDING initially
    await waitFor(() => {
      expect(screen.getByText("PENDING")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Open deepidv Verification Link")
    ).toBeInTheDocument();
  });

  test("gates payment until deepidv identity verification is VERIFIED", async () => {
    deepidvService.createSession.mockResolvedValueOnce({
      id: "test-session-456",
      session_url: "https://verify.deepidv.com/s/test-session-456",
      status: "PENDING",
    });

    deepidvService.getSession.mockResolvedValueOnce({
      session_record: {
        id: "test-session-456",
        status: "VERIFIED",
      },
    });

    render(<App />);

    fireEvent.click(screen.getByText("Proceed to Checkout"));

    fireEvent.change(screen.getByLabelText(/first name/i), {
      target: { value: "John" },
    });
    fireEvent.change(screen.getByLabelText(/last name/i), {
      target: { value: "Smith" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "john.smith@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "+15192223333" },
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Proceed to Identity Verification"));
    });

    await waitFor(() => {
      expect(deepidvService.createSession).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText("Check Verification Status")).toBeInTheDocument();
    });

    // Check Verification Status
    await act(async () => {
      fireEvent.click(screen.getByText("Check Verification Status"));
    });

    await waitFor(() => {
      expect(deepidvService.getSession).toHaveBeenCalledWith("test-session-456");
    });

    await waitFor(() => {
      expect(screen.getByText("VERIFIED")).toBeInTheDocument();
    });

    // Proceed to Payment
    fireEvent.click(screen.getByText("Proceed to Payment"));

    expect(screen.getByText("Step 3: Payment")).toBeInTheDocument();
    expect(
      screen.getByText(/Identity verified via deepidv session: test-session-456/i)
    ).toBeInTheDocument();
  });

  test("handles REJECTED status with actionable failure messaging", async () => {
    deepidvService.createSession.mockResolvedValueOnce({
      id: "test-session-789",
      session_url: "https://verify.deepidv.com/s/test-session-789",
      status: "REJECTED",
    });

    render(<App />);

    fireEvent.click(screen.getByText("Proceed to Checkout"));

    fireEvent.change(screen.getByLabelText(/first name/i), {
      target: { value: "Alex" },
    });
    fireEvent.change(screen.getByLabelText(/last name/i), {
      target: { value: "Taylor" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "alex.taylor@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "+15192223333" },
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Proceed to Identity Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("REJECTED")).toBeInTheDocument();
    });
    expect(screen.getByText("Identity Verification Failed")).toBeInTheDocument();
    expect(screen.getByText(/Cause: Your verification was not approved by deepidv/i)).toBeInTheDocument();
  });
});
