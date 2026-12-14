import { useEffect, useState } from 'react';
import { TIMER_OPTIONS } from '../../utils/disappearing';

// "Disappearing messages" popup: aa chat no timer pasand karo.
// Timer aakhi chat mate che (samne valo / badha members pan e j jue), ane have pachhi na message j bhunsay.
function DisappearingModal({ chatName, isGroup, value, onSave, onClose }) {
  const [choice, setChoice] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async () => {
    if (choice === value) return onClose();
    setSaving(true);
    const ok = await onSave(choice);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">⏳ Disappearing messages</b>
        <p className="disappear-hint">
          New messages in "{chatName}" will disappear for {isGroup ? 'everyone in the group' : 'both of you'} after the
          selected time. Messages sent before this change stay.
        </p>
        <div className="disappear-options" role="radiogroup">
          {TIMER_OPTIONS.map((o) => (
            <label key={o.seconds} className="disappear-option">
              <input
                type="radio"
                name="disappear-timer"
                checked={choice === o.seconds}
                onChange={() => setChoice(o.seconds)}
              />
              {o.label}
            </label>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DisappearingModal;
