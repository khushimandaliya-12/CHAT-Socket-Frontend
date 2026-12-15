import { useState } from 'react';
import { apiFetch } from '../../services/api';
import useRequest from '../../hooks/useRequest';
import CodeInput from '../../components/Auth/CodeInput';
import PasswordInput from '../../components/Auth/PasswordInput';
import PasswordStrength from '../../components/Auth/PasswordStrength';
import { passwordStrength } from '../../utils/password';

// Password bhulaya: email nakho -> code + navo password -> onDone() (login screen par pacha)
function ForgotPassword({ onDone, onBack }) {
  const [email, setEmail] = useState('');
  const [ticket, setTicket] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { busy, error, setError, run } = useRequest();

  const sendCode = () =>
    run(async () => {
      const res = await apiFetch('/auth/forgot-password', { method: 'POST', body: { email } });
      setTicket(res.ticket);
    });

  const submit = (e) => {
    e.preventDefault();
    if (!ticket) return sendCode();
    if (!passwordStrength(password)) return setError('Please choose a stronger password');
    if (password !== confirm) return setError("Passwords don't match");
    return run(async () => {
      await apiFetch('/auth/reset-password', { method: 'POST', body: { ticket, code, new_password: password } });
      onDone();
    });
  };

  return (
    <form onSubmit={submit}>
      <h2>
        <span className="title-emoji drop">🔑</span> Reset password
      </h2>
      {ticket ? (
        <>
          <p className="login-note">
            If <b>{email}</b> is verified on an account, we sent it a 6-digit code. Check Spam too.
          </p>
          <CodeInput value={code} onChange={setCode} onResend={sendCode} disabled={busy} />
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password"
            aria-label="New password"
            autoComplete="new-password"
            required
          />
          <PasswordStrength password={password} />
          <PasswordInput
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm new password"
            aria-label="Confirm new password"
            autoComplete="new-password"
            required
          />
        </>
      ) : (
        <>
          <p className="login-note">Enter the verified email of your account. We will send you a code.</p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            maxLength={254}
            autoFocus
            required
          />
        </>
      )}

      <button type="submit" disabled={busy}>
        {busy ? 'Please wait...' : ticket ? 'Change password' : 'Send code'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="switch">
        <button type="button" className="link-btn" onClick={onBack}>
          Back to log in
        </button>
      </p>
    </form>
  );
}

export default ForgotPassword;
