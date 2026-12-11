import { render, screen } from '@testing-library/react';
import App from './App';

// Login na hoy tyare Login screen dekhavi joie
test('login screen dekhay che', () => {
  sessionStorage.clear();
  render(<App />);
  expect(screen.getByPlaceholderText(/tamaru naam/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/^password$/i)).toBeInTheDocument();
});
