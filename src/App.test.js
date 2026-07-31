import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

test('renders expense tracker and toggles deepidv checkout section', () => {
  render(<App />);
  const checkoutButton = screen.getByText(/proceed to checkout/i);
  expect(checkoutButton).toBeInTheDocument();

  fireEvent.click(checkoutButton);
  expect(screen.getByText(/checkout with deepidv identity verification/i)).toBeInTheDocument();
});
