import { useEffect, useState } from 'react';
import DateTimePicker from './DateTimePicker';

// Kale saanje 7 vage (default samay)
const defaultTime = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(19, 0, 0, 0);
  return d;
};

// Navo group plan: shu, kyare (calendar + ghadiyal), kya. Badha Going / Maybe / No kahe.
function EventModal({ onCreate, onClose }) {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [at, setAt] = useState(defaultTime);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError('Write what the plan is');
    if (at.getTime() - Date.now() < 60 * 1000) return setError('Pick a time at least 1 minute from now');
    setSaving(true);
    const err = await onCreate({ title: title.trim(), location: location.trim(), starts_at: at.toISOString() });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">📅 New plan</b>
        <label className="field">
          What
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            maxLength={150}
            placeholder="e.g. Movie night 🍿"
            autoFocus
          />
        </label>
        <label className="field">
          Where (optional)
          <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} placeholder="e.g. PVR, Alpha One" />
        </label>
        <DateTimePicker
          value={at}
          onChange={(d) => {
            setAt(d);
            setError('');
          }}
          min={new Date()}
        />
        <small className="schedule-to">Everyone gets a reminder 1 hour before (except those who said No).</small>
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Sending...' : 'Send plan'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EventModal;
