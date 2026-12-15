import { fireEvent, render, screen } from '@testing-library/react';
import EmailSettings from './EmailSettings';
import ProfileModal from '../Chat/ProfileModal';

const reply = (data) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(data) });

test('juno user email umere: password -> code -> sabit', async () => {
  global.fetch = jest.fn((url) => reply(url.endsWith('/verify') ? { email: 'k@example.com' } : { ticket: 't1' }));
  const onProfile = jest.fn();
  render(<EmailSettings profile={{ id: 1, email: null, email_verified: false }} onProfile={onProfile} />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'k@example.com' } });
  fireEvent.change(screen.getByLabelText(/^Current password/), { target: { value: 'oldpass1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
  fireEvent.change(await screen.findByLabelText('6-digit code'), { target: { value: '12a3456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));
  expect(await screen.findByText(/Email verified/)).toBeInTheDocument();
  expect(onProfile).toHaveBeenCalledWith({ id: 1, email: 'k@example.com', email_verified: true });
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({ ticket: 't1', code: '123456' });
});

test('profile ma username, email ane birthday dekhay che', () => {
  const profile = { name: 'Khushi', username: 'khushi', email: 'k@example.com', birthday: '2000-05-04' };
  render(<ProfileModal profile={profile} onClose={() => {}} onSaved={() => {}} />);
  ['khushi', 'k@example.com', '2000-05-04'].forEach((v) => expect(screen.getByDisplayValue(v)).toBeInTheDocument());
});
