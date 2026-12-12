import { useState } from 'react';
import { apiFetch } from '../../services/api';

// Be mode: "login" (juno user) ane "register" (navo user). Safal thay to onLogin({ user, token })
function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError('');
    setPassword('');
    setConfirm('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    // Register vakhte password be vaar lakhavo, jethi typing ni bhool na thay
    if (isRegister) {
      if (password.length < 8) return setError('Password must be at least 8 characters');
      if (password !== confirm) return setError("Passwords don't match");
    }

    setLoading(true);
    try {
      const data = await apiFetch(`/auth/${mode}`, { method: 'POST', body: { name, password } });
      onLogin(data); // { user: { id, name }, token }
    } catch (err) {
      // err.status nathi = server sudhi request j na pahochi
      setError(err.status ? err.message : "Can't connect to server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <h2>💬 Chat App</h2>
        <h3>{isRegister ? 'Create account' : 'Log in'}</h3>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          autoComplete="username"
          autoFocus
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          required
        />
        {isRegister && (
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm password"
            autoComplete="new-password"
            required
          />
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Please wait...' : isRegister ? 'Register' : 'Log in'}
        </button>
        {error && <p className="error">{error}</p>}

        <p className="switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button type="button" className="link-btn" onClick={switchMode}>
            {isRegister ? 'Log in' : 'Register'}
          </button>
        </p>
      </form>
    </div>
  );
}

export default Login;
