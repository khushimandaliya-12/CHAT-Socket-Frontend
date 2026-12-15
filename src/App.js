import { useEffect, useState } from 'react';
import Login from './pages/Login/Login';
import Chat from './pages/Chat/Chat';
import AdminPanel from './pages/Admin/AdminPanel';
import socket from './services/socket';
import { getSession, saveSession, clearSession } from './utils/session';
import './styles/App.css';
import './styles/animations.css';

function App() {
  // session = { user: { id, name }, token }. Refresh pachhi pan sessionStorage mathi pacho male.
  const [session, setSession] = useState(getSession);
  const [view, setView] = useState('chat'); // 'chat' | 'admin' (admin panel, fakt admin ne button dekhay)

  const login = (data) => {
    saveSession(data);
    setSession(data);
  };

  const logout = () => {
    clearSession();
    setSession(null);
    setView('chat');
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
