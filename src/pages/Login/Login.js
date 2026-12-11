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
      if (password.length < 8) return setError('Password ochhama ochhu 8 akshar nu rakho');
      if (password !== confirm) return setError('Banne password sarkha nathi');
    }

    setLoading(true);
    try {
      const data = await apiFetch(`/auth/${mode}`, { method: 'POST', body: { name, password } });
      onLogin(data); // { user: { id, name }, token }
    } catch (err) {
      // err.status nathi = server sudhi request j na pahochi
      setError(err.status ? err.message : 'Server sathe connect nathi thatu. Backend chalu che?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <h2>💬 Chat App</h2>
        <h3>{isRegister ? 'Navu account banavo' : 'Login karo'}</h3>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tamaru naam"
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
            placeholder="Password fari lakho"
            autoComplete="new-password"
            required
          />
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Thobho...' : isRegister ? 'Register' : 'Login'}
        </button>
        {error && <p className="error">{error}</p>}

        <p className="switch">
          {isRegister ? 'Account pehlethi che?' : 'Account nathi?'}{' '}
          <button type="button" className="link-btn" onClick={switchMode}>
            {isRegister ? 'Login karo' : 'Register karo'}
          </button>
        </p>
      </form>
    </div>
  );
}

export default Login;
