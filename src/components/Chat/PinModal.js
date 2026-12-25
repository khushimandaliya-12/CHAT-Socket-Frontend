import { useEffect, useState } from 'react';
import { isValidPin, PIN_MAX, PIN_MIN } from '../../utils/chatLock';

// Chat lock PIN popup:
//   mode 'verify' -> PIN nakho (locked chats kholva / unlock karva)
//                    note = samjan ni line, submitLabel = button nu lakhan
//   mode 'set'    -> navo PIN banavo (juno hoy to hasPin=true: pehla juno PIN pan)
// onSubmit({ pin, current_pin }) -> bhool hoy to lakhan pachhu aape (popup ma dekhay)
function PinModal({ mode, hasPin, title, note, submitLabel = 'Unlock', onSubmit, onClose }) {
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [current, setCurrent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const change = (setter) => (e) => {
    setter(e.target.value);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!isValidPin(cleaned)) return setError(`PIN must be ${PIN_MIN} to ${PIN_MAX} characters`);
    if (mode === 'set' && cleaned !== confirm.trim()) return setError('PINs do not match');
    setSaving(true);
    const err = await onSubmit({ pin: cleaned, current_pin: current.trim() });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  const pinInput = (value, onChange, placeholder, autoFocus) => (
    <input
      className="pin-input"
      type="text" // "password" hoy to Chrome aane login password samji ne "Update password?" puchhe. Tapka CSS thi
      maxLength={PIN_MAX}
      autoComplete="off"
      autoCapitalize="none" // phone pehlo akshar jate moto na kare
      spellCheck={false}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoFocus={autoFocus}
    />
  );

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small pin-modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">🔒 {title}</b>
        {mode === 'set' ? (
          <>
            <small className="schedule-to">Locked chats leave your chat list and open only with this PIN.</small>
            {hasPin && pinInput(current, change(setCurrent), 'Current PIN', true)}
            {pinInput(pin, change(setPin), 'New PIN (letters or numbers)', !hasPin)}
            {pinInput(confirm, change(setConfirm), 'Confirm new PIN')}
          </>
        ) : (
          <>
            {note && <small className="schedule-to">{note}</small>}
            {pinInput(pin, change(setPin), 'Enter PIN', true)}
          </>
        )}
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Checking...' : mode === 'set' ? 'Save PIN' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PinModal;
