import { render, screen } from '@testing-library/react';
import App from './App';

test('renders checkout and deepidv verification section', () => {
  render(<App />);
  const checkoutElement = screen.getByText(/Checkout & Payment/i);
  expect(checkoutElement).toBeInTheDocument();
  const kycElement = screen.getByText(/deepidv Embedded Identity Verification/i);
  expect(kycElement).toBeInTheDocument();
});
