import { useState } from 'react';
import Login from './Login';
import Chat from './Chat';
import './App.css';

function App() {
  // sessionStorage = dar TAB nu alag. Etle 2 tab ma 2 alag user thi login kari shako (testing mate saru)
  const [me, setMe] = useState(() => JSON.parse(sessionStorage.getItem('me') || 'null'));

  const login = (user) => {
    sessionStorage.setItem('me', JSON.stringify(user));
    setMe(user);
  };

  const logout = () => {
    sessionStorage.removeItem('me');
    setMe(null);
  };

  return me ? <Chat me={me} onLogout={logout} /> : <Login onLogin={login} />;
}

export default App;
