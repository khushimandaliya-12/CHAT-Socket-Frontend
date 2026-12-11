import { useState } from 'react';

export const API = 'http://localhost:5000';

// Naam lakho -> backend ma user bane (ke pehlethi hoy to e j male) -> onLogin(user)
function Login({ onLogin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      onLogin(data); // { id, name }
    } catch {
      setError('Server sathe connect nathi thatu. Backend chalu che?');
    }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <h2>💬 Chat App</h2>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tamaru naam" autoFocus />
        <button type="submit">Start</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}

export default Login;
