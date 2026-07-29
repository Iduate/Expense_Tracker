import { render, screen } from '@testing-library/react';
import App from './App';

test('renders deepidv KYC verification section', () => {
  render(<App />);
  const headingElement = screen.getByText(/deepidv KYC Identity Verification/i);
  expect(headingElement).toBeInTheDocument();
});
