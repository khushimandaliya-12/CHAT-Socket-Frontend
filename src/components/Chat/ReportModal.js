import { useEffect, useState } from 'react';
import { shortText } from './MessageItem';

const REASONS = ['Spam', 'Abusive / harassment', 'Inappropriate content', 'Fake / scam'];

// 🚩 Message report: karan pasand karo, admin ne yaadi ma jaay
function ReportModal({ message, onReport, onClose }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [other, setOther] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const err = await onReport(reason === 'Other' ? other.trim() : reason);
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">🚩 Report message</b>
        <p className="schedule-preview">{shortText(message) || 'Message'}</p>
        <div className="disappear-options" role="radiogroup">
          {[...REASONS, 'Other'].map((r) => (
            <label key={r} className="disappear-option">
              <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
        </div>
        {reason === 'Other' && (
          <label className="field">
            <input
              value={other}
              onChange={(e) => setOther(e.target.value)}
              maxLength={300}
              placeholder="Tell us what's wrong"
              autoFocus
            />
          </label>
        )}
        <small className="schedule-to">Only admins see reports. The sender is not told who reported.</small>
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-danger" disabled={saving || (reason === 'Other' && !other.trim())}>
            {saving ? 'Sending...' : 'Report'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReportModal;
