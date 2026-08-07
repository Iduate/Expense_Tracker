import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import KYCVerification from './KYCVerification';
import * as deepidvService from '../../services/deepidv';

jest.mock('../../services/deepidv');

describe('KYCVerification component', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test('renders form when status is UNVERIFIED', () => {
    render(<KYCVerification />);
    expect(screen.getByText(/deepidv KYC Identity Verification/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/First Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Last Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
  });

  test('submits form and transitions to PENDING state on session creation', async () => {
    deepidvService.createSession.mockResolvedValueOnce({
      id: 'sess_123',
      session_url: 'https://verify.deepidv.com/sess_123',
    });

    render(<KYCVerification />);

    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: 'Smith' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'alice@example.com' } });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '+15192223333' } });

    fireEvent.click(screen.getByRole('button', { name: /Start deepidv Verification/i }));

    await waitFor(() => {
      expect(deepidvService.createSession).toHaveBeenCalledWith({
        email: 'alice@example.com',
        firstName: 'Alice',
        lastName: 'Smith',
        phone: '+15192223333',
        externalId: expect.stringMatching(/^user_/),
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Your deepidv identity verification session is currently pending/i)).toBeInTheDocument();
    });
  });

  test('renders VERIFIED UI when local storage contains VERIFIED status', () => {
    localStorage.setItem(
      'deepidv_kyc_session',
      JSON.stringify({ status: 'VERIFIED', sessionId: 'sess_999' })
    );

    render(<KYCVerification />);
    expect(
      screen.getByText(/Your identity has been successfully verified through deepidv/i)
    ).toBeInTheDocument();
  });

  test('renders REJECTED UI with retry button when status is REJECTED', () => {
    localStorage.setItem(
      'deepidv_kyc_session',
      JSON.stringify({ status: 'REJECTED', sessionId: 'sess_888' })
    );

    render(<KYCVerification />);
    expect(screen.getByText(/Verification Rejected/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry deepidv Verification/i })).toBeInTheDocument();
  });

  test('renders EXPIRED UI with restart button when status is EXPIRED', () => {
    localStorage.setItem(
      'deepidv_kyc_session',
      JSON.stringify({ status: 'EXPIRED', sessionId: 'sess_777' })
    );

    render(<KYCVerification />);
    expect(screen.getByText(/Verification Link Expired/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start New deepidv Session/i })).toBeInTheDocument();
  });
});
