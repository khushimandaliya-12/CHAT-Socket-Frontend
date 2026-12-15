import { useEffect, useState } from 'react';

// Chat lock PIN popup:
//   mode 'verify' -> PIN nakho (locked chats kholva / unlock karva)
//   mode 'set'    -> navo PIN banavo (juno hoy to hasPin=true: pehla juno PIN pan)
// onSubmit({ pin, current_pin }) -> bhool hoy to lakhan pachhu aape (popup ma dekhay)
function PinModal({ mode, hasPin, title, onSubmit, onClose }) {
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

  const digits = (setter) => (e) => {
    setter(e.target.value.replace(/\D/g, '').slice(0, 6)); // fakt ank, 6 sudhi
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin)) return setError('PIN must be 4 to 6 digits');
    if (mode === 'set' && pin !== confirm) return setError('PINs do not match');
    setSaving(true);
    const err = await onSubmit({ pin, current_pin: current });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  const pinInput = (value, onChange, placeholder, autoFocus) => (
    <input
      className="pin-input"
      type="password"
      inputMode="numeric"
      autoComplete="off"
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
            <small className="schedule-to">Locked chats are hidden from your chat list until you enter this PIN.</small>
            {hasPin && pinInput(current, digits(setCurrent), 'Current PIN', true)}
            {pinInput(pin, digits(setPin), 'New PIN (4-6 digits)', !hasPin)}
            {pinInput(confirm, digits(setConfirm), 'Confirm new PIN')}
          </>
        ) : (
          pinInput(pin, digits(setPin), 'Enter PIN', true)
        )}
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Checking...' : mode === 'set' ? 'Save PIN' : 'Unlock'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PinModal;
