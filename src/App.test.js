import { render, screen } from '@testing-library/react';
import App from './App';

test('renders deepidv KYC verification section', () => {
  render(<App />);
  const kycHeader = screen.getByText(/deepidv KYC Identity Verification/i);
  expect(kycHeader).toBeInTheDocument();
});

test('renders Add New Expense button', () => {
  render(<App />);
  const addExpenseBtn = screen.getByText(/Add New Expense/i);
  expect(addExpenseBtn).toBeInTheDocument();
});
