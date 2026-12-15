import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';

// Navo group banavvanu form (popup): naam + members pasand karo.
//   users = mara sivay na badha users, onCreated(group) = group bani gayo
function CreateGroupModal({ users, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [picked, setPicked] = useState(new Set());
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Esc thi bandh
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

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a group name');
    if (!picked.size) return setError('Select at least one member');
    setSaving(true);
    setError('');
    try {
      const group = await apiFetch('/groups', { method: 'POST', body: { name: name.trim(), member_ids: [...picked] } });
      onCreated(group);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <b>New group</b>
          <button type="button" onClick={onClose} title="Close">✕</button>
        </div>

        <label className="field">
          <span>Group name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="e.g. College Friends" autoFocus />
        </label>

        <label className="field">
          <span>Members ({picked.size} selected)</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name..." />
        </label>

        <div className="pick-list">
          {shown.length === 0 && <p className="hint">No users found</p>}
          {shown.map((u) => (
            <label key={u.id} className={'pick-row' + (picked.has(u.id) ? ' on' : '')}>
              <input type="checkbox" checked={picked.has(u.id)} onChange={() => toggle(u.id)} />
              <span className="avatar sm">{u.name[0].toUpperCase()}</span>
              <span>
                {u.name} <small className="user-handle">@{u.username}</small>
              </span>
            </label>
          ))}
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Creating...' : 'Create group'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateGroupModal;
