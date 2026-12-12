import { useEffect, useRef, useState } from 'react';
import { apiFetch, apiUpload } from '../../services/api';
import Avatar from './Avatar';

// Mari profile: photo badlo / kadho ane "about" lakho
function ProfileModal({ profile, onClose, onSaved }) {
  const [about, setAbout] = useState(profile?.about || '');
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

  const saveAbout = (e) => {
    e.preventDefault();
    run(() => apiFetch('/users/me', { method: 'PATCH', body: { about } }), true);
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={saveAbout}>
        <div className="modal-head">
          <b>Mari profile</b>
          <button type="button" onClick={onClose} title="Bandh karo">
            ✕
          </button>
        </div>

        <div className="profile-photo">
          <Avatar name={profile?.name} url={profile?.avatar_url} size="xl" />
          <div className="profile-photo-actions">
            <input type="file" ref={fileRef} accept="image/*" onChange={pickPhoto} hidden />
            <button type="button" className="btn-primary" onClick={() => fileRef.current.click()} disabled={busy}>
              {profile?.avatar_url ? 'Photo badlo' : 'Photo mukko'}
            </button>
            {profile?.avatar_url && (
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() => run(() => apiFetch('/users/me/avatar', { method: 'DELETE' }))}
              >
                Photo kadho
              </button>
            )}
          </div>
        </div>

        <label className="field">
          <span>Naam</span>
          <input value={profile?.name || ''} disabled />
        </label>
        <label className="field">
          <span>About ({about.length}/200)</span>
          <input
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            maxLength={200}
            placeholder="Jem ke: Busy 📚"
          />
        </label>

        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Save thay chhe...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProfileModal;
