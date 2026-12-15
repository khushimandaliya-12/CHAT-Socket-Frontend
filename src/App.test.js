import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { passwordStrength } from './utils/password';

beforeEach(() => sessionStorage.clear());

// Login na hoy tyare Login screen dekhavi joie
test('login screen dekhay che', () => {
  render(<App />);
  expect(screen.getByLabelText('Username')).toBeInTheDocument();
  expect(screen.getByLabelText('Password')).toBeInTheDocument();
  expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
});

test('register ma naam, username, email ane password na niyam dekhay che', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  expect(screen.getByLabelText('Full name')).toBeInTheDocument();
  expect(screen.getByLabelText('Email')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: '12345678' } });
  expect(screen.getByText('Too weak')).toBeInTheDocument();
});

test('password ni majbooti', () => {
  expect(passwordStrength('12345678')).toBe(0); // akshar nathi
  expect(passwordStrength('mango47')).toBe(0); // 8 thi ochha
  expect(passwordStrength('mango4tree')).toBe(1);
  expect(passwordStrength('Mango-4-Tree-River')).toBe(3);
});

// Server na badle: path pramane javab
const mockApi = (replies) => {
  global.fetch = jest.fn((url) => {
    const path = Object.keys(replies).find((p) => url.endsWith(p));
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(replies[path]) });
  });
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('register pachhi email code ni screen aave che', async () => {
  mockApi({ '/auth/register': { ticket: 't1' } });
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  type('Full name', 'Khushi Patel');
  type('Username', 'khushi.patel');
  type('Email', 'k@example.com');
  type('Password', 'mango4tree');
  type('Confirm password', 'mango4tree');
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  expect(await screen.findByLabelText('6-digit code')).toBeInTheDocument();
  expect(screen.getByText('k@example.com')).toBeInTheDocument();
});

test('forgot password: email -> code + navo password -> login', async () => {
  mockApi({ '/auth/forgot-password': { ticket: 't2' }, '/auth/reset-password': { ok: true } });
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
  type('Email', 'k@example.com');
  fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
  fireEvent.change(await screen.findByLabelText('6-digit code'), { target: { value: '123456' } });
  type('New password', 'river7stone');
  type('Confirm new password', 'river7stone');
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
  expect(await screen.findByText(/Password changed/)).toBeInTheDocument();
  const body = JSON.parse(global.fetch.mock.calls[1][1].body);
  expect(body).toEqual({ ticket: 't2', code: '123456', new_password: 'river7stone' });
});

test('email address khotu hoy to code ni screen par error aave che', async () => {
  mockApi({ '/auth/register': { ticket: 't3' }, '/auth/email-status': { undeliverable: true } });
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  type('Full name', 'Khushi');
  type('Username', 'khushi.patel');
  type('Email', 'nathi.j@gmail.com');
  type('Password', 'mango4tree');
  type('Confirm password', 'mango4tree');
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  expect(await screen.findByText(/doesn't exist/, {}, { timeout: 7000 })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Change email' }));
  expect(screen.getByLabelText('Email')).toHaveValue('nathi.j@gmail.com');
}, 10000);
