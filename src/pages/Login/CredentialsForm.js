import { apiFetch } from '../../services/api';
import useRequest from '../../hooks/useRequest';
import PasswordInput from '../../components/Auth/PasswordInput';
import PasswordStrength from '../../components/Auth/PasswordStrength';
import { passwordStrength } from '../../utils/password';

// Login ane Register nu form. onResult(data): { user, token } athva { ticket } (email par code gayo)
function CredentialsForm({ isRegister, form, setForm, notice, onResult, onSwitch, onForgot }) {
  const { busy, error, setError, run } = useRequest();

  // Dar khana mate: name="username" hoy to form.username badle
  const field = (name) => ({
    name,
    value: form[name],
    onChange: (e) => setForm((old) => ({ ...old, [name]: e.target.value })),
    required: true,
  });

  const submit = (e) => {
    e.preventDefault();
    const { name, username, email, password, confirm } = form;

    // Register vakhte password be vaar lakhavo, jethi typing ni bhool na thay
    if (isRegister) {
      if (!passwordStrength(password)) return setError('Please choose a stronger password');
      if (password !== confirm) return setError("Passwords don't match");
    }
    const path = isRegister ? '/auth/register' : '/auth/login';
    const body = isRegister ? { name, username, email, password } : { username, password };
    return run(async () => onResult(await apiFetch(path, { method: 'POST', body })));
  };

  return (
    <form onSubmit={submit}>
      <h2>
        <span className="title-emoji">💬</span> Chat App
      </h2>
      <h3>{isRegister ? 'Create account' : 'Log in'}</h3>
      {notice && <p className="login-note good">{notice}</p>}

      {isRegister && (
        <input {...field('name')} placeholder="Full name" aria-label="Full name" autoComplete="name" maxLength={100} />
      )}
      <input
        {...field('username')}
        placeholder={isRegister ? 'Username (e.g. khushi.patel)' : 'Username'}
        aria-label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={30}
        autoFocus
      />
      {isRegister && (
        <input {...field('email')} type="email" placeholder="Email" aria-label="Email" autoComplete="email" maxLength={254} />
      )}
      <PasswordInput
        {...field('password')}
        placeholder="Password"
        aria-label="Password"
        autoComplete={isRegister ? 'new-password' : 'current-password'}
      />
      {isRegister ? (
        <>
          <PasswordStrength password={form.password} />
          <PasswordInput
            {...field('confirm')}
            placeholder="Confirm password"
            aria-label="Confirm password"
            autoComplete="new-password"
          />
        </>
      ) : (
        <button type="button" className="link-btn forgot-link" onClick={onForgot}>
          Forgot password?
        </button>
      )}

      <button type="submit" disabled={busy}>
        {busy ? 'Please wait...' : isRegister ? 'Register' : 'Log in'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <p className="switch">
        {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button type="button" className="link-btn" onClick={onSwitch}>
          {isRegister ? 'Log in' : 'Register'}
        </button>
      </p>
    </form>
  );
}

export default CredentialsForm;
