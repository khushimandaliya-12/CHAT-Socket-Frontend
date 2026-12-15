import { useState } from 'react';
import { apiFetch } from '../../services/api';
import useRequest from '../../hooks/useRequest';
import useUndeliverable, { UNDELIVERABLE_TEXT } from '../../hooks/useUndeliverable';
import CodeInput from '../../components/Auth/CodeInput';

// Register no bijo step: email ma aavelo code nakho -> account bane ane login thay.
// form = register ma bharelu (code fari mangavva mate), ticket = server e aapelo
function VerifyEmail({ form, ticket: firstTicket, onLogin, onBack }) {
  const [ticket, setTicket] = useState(firstTicket);
  const [code, setCode] = useState('');
  const { busy, error, run } = useRequest();
  const undeliverable = useUndeliverable(ticket);

  const resend = () =>
    run(async () => {
      const { name, username, email, password } = form;
      const res = await apiFetch('/auth/register', { method: 'POST', body: { name, username, email, password } });
      setTicket(res.ticket);
    });

  const submit = (e) => {
    e.preventDefault();
    run(async () => onLogin(await apiFetch('/auth/register/verify', { method: 'POST', body: { ticket, code } })));
  };

  // Address j nathi: code ni raah jovdavvi nahi, sidhu email sudharva moklo
  if (undeliverable) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onBack();
        }}
      >
        <h2>
          <span className="title-emoji shake">❌</span> Email not found
        </h2>
        <p className="login-note">
          <b>{form.email}</b>
        </p>
        <p className="error" role="alert">
          {UNDELIVERABLE_TEXT}
        </p>
        <button type="submit">Change email</button>
      </form>
    );
  }

  return (
    <form onSubmit={submit}>
      <h2>
        <span className="title-emoji drop">📧</span> Check your email
      </h2>
      <p className="login-note">
        If <b>{form.email}</b> is a real address, a 6-digit code will arrive in a minute. Check Spam too.
      </p>
      <p className="login-note">
        No code? Then this address is probably wrong. Your account is created only after you enter the code.
      </p>
      <CodeInput value={code} onChange={setCode} onResend={resend} disabled={busy} />
      <button type="submit" disabled={busy}>
        {busy ? 'Please wait...' : 'Verify and create account'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="switch">
        Wrong email?{' '}
        <button type="button" className="link-btn" onClick={onBack}>
          Go back
        </button>
      </p>
    </form>
  );
}

export default VerifyEmail;
