import { render, screen } from '@testing-library/react';
import App from './App';

test('renders KYC onboarding gate when not verified', () => {
  render(<App />);
  const headerElement = screen.getByText(/Verify Your Identity/i);
  expect(headerElement).toBeInTheDocument();
});

