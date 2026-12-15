import { useEffect, useState } from 'react';

// Backend (utils/checklists.js) jetla j
const MAX_ITEMS = 50;
const MAX_TEXT = 200;

// Navu group checklist: title ane items (chhello item bharay etle navo khali jate aave)
function ChecklistModal({ onCreate, onClose }) {
  const [title, setTitle] = useState('');
  const [items, setItems] = useState(['', '']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const setItem = (i, value) => {
    setError('');
    setItems((old) => {
      const next = old.map((x, j) => (j === i ? value : x));
      if (i === next.length - 1 && value.trim() && next.length < MAX_ITEMS) next.push('');
      return next;
    });
  };
  const removeItem = (i) => setItems((old) => (old.length > 1 ? old.filter((_, j) => j !== i) : old));

  const filled = items.map((x) => x.trim()).filter(Boolean);
  const canCreate = title.trim() && filled.length > 0 && !saving;

  const submit = async (e) => {
    e.preventDefault();
    if (!canCreate) return;
    setSaving(true);
    const err = await onCreate({ title: title.trim(), items: filled });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">✅ Create checklist</b>
        <label className="field">
          Title
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            maxLength={MAX_TEXT}
            placeholder="e.g. Trip packing"
            autoFocus
          />
        </label>
        <div className="field">
          Items
          <div className="poll-edit-options">
            {items.map((x, i) => (
              <div key={i} className="poll-edit-row">
                <input value={x} onChange={(e) => setItem(i, e.target.value)} maxLength={MAX_TEXT} placeholder={`Item ${i + 1}`} />
                {items.length > 1 && (
                  <button type="button" className="poll-edit-remove" onClick={() => removeItem(i)} title="Remove">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <small className="schedule-to">Everyone in the group can tick items and add more.</small>
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={!canCreate}>
            {saving ? 'Sending...' : 'Send checklist'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ChecklistModal;
