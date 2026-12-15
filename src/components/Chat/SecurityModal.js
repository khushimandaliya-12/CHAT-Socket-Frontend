import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import EmailSettings from '../Auth/EmailSettings';
import PasswordInput from '../Auth/PasswordInput';
import PasswordStrength from '../Auth/PasswordStrength';
import { passwordStrength } from '../../utils/password';

// Suraksha: recovery email / password badlo / bija badha device mathi logout.
// Banne pachhi server navo token aape -> aa device logged in rahe (onSession), bija device turant logout.
function SecurityModal({ profile, onProfile, onClose, onSession }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async (fn, okText) => {
    setBusy(true);
    setError('');
    setDone('');
    try {
      onSession(await fn()); // navo token save + socket fari jodaay
      setDone(okText);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = (e) => {
    e.preventDefault();
    if (!passwordStrength(next)) return setError('Please choose a stronger password');
    if (next !== confirm) return setError('New passwords do not match');
    run(
      () => apiFetch('/auth/change-password', { method: 'POST', body: { current_password: current, new_password: next } }),
      '✅ Password changed. You were logged out on all other devices.',
    );
  };

  const logoutOthers = () => {
    if (!window.confirm('Log out on all other devices? (This device stays logged in)')) return;
    run(() => apiFetch('/auth/logout-all', { method: 'POST' }), '✅ Logged out on all other devices.');
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal security-modal">
        <div className="modal-head">
          <b>🔒 Security</b>
          <button type="button" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        <EmailSettings profile={profile} onProfile={onProfile} />

        <div className="security-divider" />

        <form className="security-form" onSubmit={changePassword}>
          <h4 className="panel-title">Change password</h4>
          <label className="field">
            <span>Current password</span>
            <PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
          </label>
          <label className="field">
            <span>New password</span>
            <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required />
          </label>
          <PasswordStrength password={next} />
          <label className="field">
            <span>Confirm new password</span>
            <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
          </label>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Please wait...' : 'Change password'}
          </button>
        </form>

        <div className="security-divider" />

        <div>
          <h4 className="panel-title">Devices</h4>
          <p className="security-note">Lost a phone or used a shared computer? Log out everywhere else.</p>
          <button type="button" className="btn-danger-ghost" onClick={logoutOthers} disabled={busy}>
            Log out other devices
          </button>
        </div>

        {error && <p className="form-error">{error}</p>}
        {done && <p className="security-done">{done}</p>}
      </div>
    </div>
  );
}

export default SecurityModal;
