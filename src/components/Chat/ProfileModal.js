import { useEffect, useRef, useState } from 'react';
import { apiFetch, apiUpload } from '../../services/api';
import Avatar from './Avatar';

// Mari profile: photo badlo / kadho, "about" ane 🎂 birthday (email Security ma, OTP sathe badlay)
function ProfileModal({ profile, onClose, onSaved }) {
  const [about, setAbout] = useState(profile?.about || '');
  const [birthday, setBirthday] = useState(profile?.birthday || ''); // "YYYY-MM-DD"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // close = true hoy to kaam pachhi popup bandh (About save). Photo badlya pachhi khulu rahe.
  const run = async (fn, close = false) => {
    setBusy(true);
    setError('');
    try {
      onSaved(await fn());
      if (close) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) run(() => apiUpload('/users/me/avatar', file));
  };

  const saveProfile = (e) => {
    e.preventDefault();
    run(() => apiFetch('/users/me', { method: 'PATCH', body: { about, birthday: birthday || null } }), true);
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={saveProfile}>
        <div className="modal-head">
          <b>Profile</b>
          <button type="button" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        <div className="profile-photo">
          <Avatar name={profile?.name} url={profile?.avatar_url} size="xl" />
          <div className="profile-photo-actions">
            <input type="file" ref={fileRef} accept="image/*" onChange={pickPhoto} hidden />
            <button type="button" className="btn-primary" onClick={() => fileRef.current.click()} disabled={busy}>
              {profile?.avatar_url ? 'Change photo' : 'Add photo'}
            </button>
            {profile?.avatar_url && (
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() => run(() => apiFetch('/users/me/avatar', { method: 'DELETE' }))}
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        <label className="field">
          <span>Name</span>
          <input value={profile?.name || ''} disabled />
        </label>
        <label className="field">
          <span>Username (for login, and for friends to find you)</span>
          <input value={profile?.username || ''} disabled />
        </label>
        <label className="field">
          <span>Email (change it in 🔒 Security)</span>
          <input value={profile?.email || 'Not added'} disabled />
        </label>
        <label className="field">
          <span>About ({about.length}/200)</span>
          <input
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            maxLength={200}
            placeholder="e.g. Busy 📚"
          />
        </label>

        <label className="field">
          <span>🎂 Birthday (others see only day & month)</span>
          <input
            type="date"
            value={birthday}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setBirthday(e.target.value)}
          />
        </label>

        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProfileModal;
