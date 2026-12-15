import { useState } from 'react';
import { apiFetch } from '../../services/api';
import useRequest from '../../hooks/useRequest';
import useUndeliverable, { UNDELIVERABLE_TEXT } from '../../hooks/useUndeliverable';
import CodeInput from './CodeInput';
import PasswordInput from './PasswordInput';

// Recovery email: password nakho -> email par code -> code nakho -> sabit.
// "Forgot password" aa j email par chale, etle juna users e ahi umervo.
function EmailSettings({ profile, onProfile }) {
  const [email, setEmail] = useState(profile?.email || '');
  const [password, setPassword] = useState('');
  const [ticket, setTicket] = useState(null); // code mokalyo hoy to
  const [code, setCode] = useState('');
  const [done, setDone] = useState(false);
  const { busy, error, run } = useRequest();
  const undeliverable = useUndeliverable(ticket);

  const verified = Boolean(profile?.email_verified);

  const sendCode = () =>
    run(async () => {
      const res = await apiFetch('/auth/email', { method: 'POST', body: { email, current_password: password } });
      setTicket(res.ticket);
    });

  const submit = (e) => {
    e.preventDefault();
    setDone(false);
    if (!ticket) return sendCode();
    return run(async () => {
      const res = await apiFetch('/auth/email/verify', { method: 'POST', body: { ticket, code } });
      onProfile({ ...profile, email: res.email, email_verified: true });
      setTicket(null);
      setCode('');
      setPassword('');
      setDone(true);
    });
  };

  return (
    <form className="security-form" onSubmit={submit}>
      <h4 className="panel-title">Recovery email</h4>
      <p className="security-note">
        {verified ? `✅ ${profile.email} is verified.` : '⚠️ Add and verify your email, so you can reset a forgotten password.'}
      </p>

      {ticket ? (
        <>
          <p className="security-note">Enter the code we sent to {email}. Check Spam too.</p>
          <CodeInput value={code} onChange={setCode} onResend={sendCode} disabled={busy} />
          <button type="button" className="btn-ghost" onClick={() => setTicket(null)} disabled={busy}>
            Wrong email? Change it
          </button>
        </>
      ) : (
        <>
          <label className="field">
            <span>{verified ? 'New email' : 'Email'}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} required />
          </label>
          <label className="field">
            <span>Current password</span>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
        </>
      )}

      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? 'Please wait...' : ticket ? 'Verify email' : 'Send code'}
      </button>
      {undeliverable && <p className="form-error">❌ {UNDELIVERABLE_TEXT}</p>}
      {error && <p className="form-error">{error}</p>}
      {done && <p className="security-done">✅ Email verified.</p>}
    </form>
  );
}

export default EmailSettings;
