import { render, screen } from '@testing-library/react';
import App from './App';

test('renders deepidv KYC verification card initially', () => {
  render(<App />);
  const headingElement = screen.getByText(/Identity Verification Required/i);
  const buttonElement = screen.getByText(/Verify with deepidv/i);
  expect(headingElement).toBeInTheDocument();
  expect(buttonElement).toBeInTheDocument();
});
