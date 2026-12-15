import { useEffect, useState } from 'react';
import Avatar from './Avatar';

// Users mathi ghana pasand karo (group ma member umerva). users = pasand kari shakay eva
function MemberPickerModal({ title, users, actionLabel, onClose, onPick }) {
  const [picked, setPicked] = useState(new Set());
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (id) =>
    setPicked((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const shown = users.filter((u) => u.name.toLowerCase().includes(search.trim().toLowerCase()));

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onPick([...picked]);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>{title}</b>
          <button type="button" onClick={onClose} title="Close">
            ✕
          </button>
        </div>
        <label className="field">
          <span>{picked.size} selected</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name..." autoFocus />
        </label>
        <div className="pick-list">
          {shown.length === 0 && <p className="hint">No more users to add</p>}
          {shown.map((u) => (
            <label key={u.id} className={'pick-row' + (picked.has(u.id) ? ' on' : '')}>
              <input type="checkbox" checked={picked.has(u.id)} onChange={() => toggle(u.id)} />
              <Avatar name={u.name} url={u.avatar_url} size="sm" />
              <span>
                {u.name} <small className="user-handle">@{u.username}</small>
              </span>
            </label>
          ))}
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={!picked.size || busy} onClick={submit}>
            {busy ? '...' : `${actionLabel}${picked.size ? ` (${picked.size})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default MemberPickerModal;
