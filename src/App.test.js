import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

test('renders KYC Verification prompt and gates expense submission', () => {
  render(<App />);

  // Check that the KYC header is present
  const kycHeader = screen.getByText(/KYC Verification/i);
  expect(kycHeader).toBeInTheDocument();

  // Check that the gate warning message is shown
  const gateMessage = screen.getByText(/Verification Required/i);
  expect(gateMessage).toBeInTheDocument();

  // Check that the "Add New Expense" button is NOT rendered yet since we are unverified
  const addExpenseButton = screen.queryByText(/Add New Expense/i);
  expect(addExpenseButton).not.toBeInTheDocument();
});

