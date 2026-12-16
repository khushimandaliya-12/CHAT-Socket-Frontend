import { useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import LoginBackdrop from '../../components/Auth/LoginBackdrop';
import CredentialsForm from './CredentialsForm';
import VerifyEmail from './VerifyEmail';
import ForgotPassword from './ForgotPassword';

const EMPTY = { name: '', username: '', email: '', password: '', confirm: '' };

// Login thata pehla ni badhi screen: 'login' | 'register' | 'verify' (email code) | 'forgot'
// Safal thay to onLogin({ user, token })
function Login({ onLogin }) {
  const [view, setView] = useState('login');
  const [form, setForm] = useState(EMPTY); // ahi rakhyu che jethi "Go back" par bharelu na jaay
  const [ticket, setTicket] = useState(null);
  const [notice, setNotice] = useState('');

  const show = (next) => {
    setView(next);
    setNotice('');
    setForm((old) => ({ ...old, password: '', confirm: '' }));
  };

  // Phone nu back: code -> form -> login
  useBackClose(view !== 'login', () => show('login'));
  useBackClose(view === 'verify', () => setView('register'));

  const onResult = (data) => {
    if (!data.ticket) return onLogin(data);
    setTicket(data.ticket);
    return setView('verify');
  };

  return (
    <div className="login">
      <LoginBackdrop />
      {view === 'verify' && (
        <VerifyEmail form={form} ticket={ticket} onLogin={onLogin} onBack={() => setView('register')} />
      )}
      {view === 'forgot' && (
        <ForgotPassword
          onBack={() => show('login')}
          onDone={() => {
            show('login');
            setNotice('✅ Password changed. Log in with your new password.');
          }}
        />
      )}
      {(view === 'login' || view === 'register') && (
        <CredentialsForm
          key={view}
          isRegister={view === 'register'}
          form={form}
          setForm={setForm}
          notice={notice}
          onResult={onResult}
          onSwitch={() => show(view === 'register' ? 'login' : 'register')}
          onForgot={() => show('forgot')}
        />
      )}
    </div>
  );
}

export default Login;
