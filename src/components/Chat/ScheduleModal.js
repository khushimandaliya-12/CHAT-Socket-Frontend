import { useEffect, useState } from 'react';
import DateTimePicker from './DateTimePicker';

// Minute sudhi kapo (seconds 0) - quick button "pasand che?" sarkhavva
const toMinute = (d) => {
  const x = new Date(d);
  x.setSeconds(0, 0);
  return x;
};

// Jaldi pasand: 1 kalak pachhi, aaje raat 9 (jati rahi hoy to kale), kale savare 9
function quickTimes() {
  const now = new Date();
  const inHour = toMinute(new Date(now.getTime() + 60 * 60 * 1000));
  const tonight = new Date(now);
  tonight.setHours(21, 0, 0, 0);
  if (tonight <= now) tonight.setDate(tonight.getDate() + 1);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return [
    { label: 'In 1 hour', at: inHour },
    { label: tonight.getDate() === now.getDate() ? 'Tonight, 9 PM' : 'Tomorrow, 9 PM', at: tonight },
    { label: 'Tomorrow, 9 AM', at: tomorrow },
  ];
}

// "Pachhi mokalo" popup: lakhelo message kyare mokalvo e samay pasand karo (calendar + ghadiyal)
function ScheduleModal({ chatName, text, onSchedule, onClose }) {
  const [at, setAt] = useState(() => quickTimes()[0].at);
  const [pickerKey, setPickerKey] = useState(0); // quick button pachhi picker no mahino pan badlay
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const choose = (date) => {
    setAt(date);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (at.getTime() - Date.now() < 60 * 1000) return setError('Pick a time at least 1 minute from now');
    setSaving(true);
    const err = await onSchedule(at.toISOString());
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">⏰ Schedule message</b>
        <small className="schedule-to">To {chatName}</small>
        <p className="schedule-preview">{text}</p>

        <div className="schedule-quick">
          {quickTimes().map((q) => (
            <button
              key={q.label}
              type="button"
              className={at.getTime() === q.at.getTime() ? 'on' : ''}
              onClick={() => {
                choose(q.at);
                setPickerKey((k) => k + 1);
              }}
            >
              {q.label}
            </button>
          ))}
        </div>

        <DateTimePicker key={pickerKey} value={at} onChange={choose} min={new Date()} />
        {error && <small className="form-error">{error}</small>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Schedule'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ScheduleModal;
