import { useEffect, useState } from 'react';
import DateTimePicker from './DateTimePicker';
import { shortText } from './MessageItem';

// Jaldi pasand: 20 minute, 1 kalak, 3 kalak, kale savare 9
function quickTimes() {
  const now = Date.now();
  const at = (ms) => {
    const d = new Date(now + ms);
    d.setSeconds(0, 0);
    return d;
  };
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return [
    { label: 'In 20 min', at: at(20 * 60 * 1000) },
    { label: 'In 1 hour', at: at(60 * 60 * 1000) },
    { label: 'In 3 hours', at: at(3 * 60 * 60 * 1000) },
    { label: 'Tomorrow, 9 AM', at: tomorrow },
  ];
}

// "Remind me" popup: aa message mate kyare yaad apavvu (fakt mane). Pehla thi hoy to "Remove" pan.
function RemindModal({ message, onSave, onRemove, onClose }) {
  const [at, setAt] = useState(() => quickTimes()[1].at);
  const [pickerKey, setPickerKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async (action) => {
    setSaving(true);
    const err = await action();
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  const submit = (e) => {
    e.preventDefault();
    if (at.getTime() - Date.now() < 60 * 1000) return setError('Pick a time at least 1 minute from now');
    run(() => onSave(at.toISOString()));
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">🔔 Remind me</b>
        <p className="schedule-preview">{shortText(message) || 'Message'}</p>
        {message.remind_at && (
          <small className="schedule-to">
            Reminder set for {new Date(message.remind_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
          </small>
        )}

        <div className="schedule-quick">
          {quickTimes().map((q) => (
            <button
              key={q.label}
              type="button"
              className={at.getTime() === q.at.getTime() ? 'on' : ''}
              onClick={() => {
                setAt(q.at);
                setError('');
                setPickerKey((k) => k + 1);
              }}
            >
              {q.label}
            </button>
          ))}
        </div>

        <DateTimePicker
          key={pickerKey}
          value={at}
          onChange={(d) => {
            setAt(d);
            setError('');
          }}
          min={new Date()}
        />
        {error && <small className="form-error">{error}</small>}

        <div className="modal-actions">
          {message.remind_at && (
            <button type="button" className="btn-danger-ghost" onClick={() => run(onRemove)} disabled={saving}>
              Remove
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : message.remind_at ? 'Update' : 'Set reminder'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default RemindModal;
