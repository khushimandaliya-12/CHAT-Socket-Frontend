import { useEffect, useState } from 'react';
import Login from './pages/Login/Login';
import Chat from './pages/Chat/Chat';
import socket from './services/socket';
import { getSession, saveSession, clearSession } from './utils/session';
import './styles/App.css';

function App() {
  // session = { user: { id, name }, token }. Refresh pachhi pan sessionStorage mathi pacho male.
  const [session, setSession] = useState(getSession);

  const login = (data) => {
    saveSession(data);
    setSession(data);
  };

  const logout = () => {
    clearSession();
    setSession(null);
  };

  // Login hoy tyare j socket connect karo, ane token sathe (server e check karse)
  useEffect(() => {
    if (!session) return;
    socket.auth = { token: session.token };
    socket.connect();

    // Token khotu ke expire thai gayu -> server connection na aape -> login screen par pacha
    const onError = (err) => {
      if (err.message === 'unauthorized') logout();
    };
    socket.on('connect_error', onError);

    // Connection tutyu ane pote fari na jodaay (server e kadhi nakhyu) -> fari jodo
    const onDisconnect = (reason) => {
      if (reason === 'io server disconnect') socket.connect();
    };
    socket.on('disconnect', onDisconnect);

    // Tab par pacha aavo tyare connection na hoy to fari jodo (sleep / net gayu hoy to)
    const ensureConnected = () => {
      if (!document.hidden && !socket.connected) socket.connect();
    };
    document.addEventListener('visibilitychange', ensureConnected);
    window.addEventListener('focus', ensureConnected);
    window.addEventListener('online', ensureConnected);

    return () => {
      socket.off('connect_error', onError);
      socket.off('disconnect', onDisconnect);
      document.removeEventListener('visibilitychange', ensureConnected);
      window.removeEventListener('focus', ensureConnected);
      window.removeEventListener('online', ensureConnected);
      socket.disconnect();
    };
  }, [session]);

  return session ? <Chat me={session.user} onLogout={logout} /> : <Login onLogin={login} />;
}

export default App;
