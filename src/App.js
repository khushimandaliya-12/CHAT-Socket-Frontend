import { useEffect, useState } from 'react';
import Login from './pages/Login/Login';
import Chat from './pages/Chat/Chat';
import AdminPanel from './pages/Admin/AdminPanel';
import { clearDrafts } from './hooks/useDrafts';
import socket from './services/socket';
import { apiFetch } from './services/api';
import { disablePush, enablePush } from './services/notifications';
import { getSession, saveSession, clearSession, needsRenewal, onSessionChange } from './utils/session';
import './styles/App.css';
import './styles/animations.css';
import './styles/together.css';

function App() {
  // session = { user: { id, name }, token }. Browser fari kholo to pan localStorage mathi pacho male.
  const [session, setSession] = useState(getSession);
  const [view, setView] = useState('chat'); // 'chat' | 'admin' (admin panel, fakt admin ne button dekhay)

  const login = (data) => {
    saveSession(data);
    setSession(data);
  };

  const logout = async () => {
    await disablePush().catch(() => {}); // have aa phone par notification nahi
    const userId = getSession()?.user.id;
    if (userId) clearDrafts(userId);
    clearSession();
    setSession(null);
    setView('chat');
  };

  // Token juno thayo hoy to navo lo. 401 = have login nathi (password badlyo / ban).
  useEffect(() => {
    if (!getSession() || !needsRenewal()) return;
    apiFetch('/auth/renew', { method: 'POST' })
      .then(login)
      .catch((err) => err.status === 401 && logout());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Bija tab ma logout / biju login
  useEffect(
    () =>
      onSessionChange((next) => {
        setSession(next);
        if (!next) setView('chat');
      }),
    [],
  );

  // Page bandh hoy tyare pan notification aave (permission aapeli hoy to)
  useEffect(() => {
    if (session) enablePush();
  }, [session]);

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

    // Tab par pacha aavo tyare connection tapaso (sleep / net gayu hoy to):
    //   jodayelu j nathi -> jodo
    //   "jodayelu" dekhay pan server javab na aape (mrut connection) -> todi ne fari jodo
    const ensureConnected = () => {
      if (document.hidden) return;
      if (!socket.connected) {
        socket.connect();
        return;
      }
      socket.timeout(4000).emit('health', (err) => {
        if (err) {
          socket.disconnect();
          socket.connect();
        }
      });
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

  if (!session) return <Login onLogin={login} />;
  if (view === 'admin') return <AdminPanel me={session.user} onBack={() => setView('chat')} />;
  return <Chat me={session.user} onLogout={logout} onSession={login} onOpenAdmin={() => setView('admin')} />;
}

export default App;
