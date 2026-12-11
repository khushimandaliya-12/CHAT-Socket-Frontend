import { useEffect, useState } from 'react';
import { shortText } from './MessageItem';

const MAX_TARGETS = 10;

// Forward popup: kai kai chat ma mokalvu e pasand karo (10 sudhi)
//   chats = sidebar ni list [{ key, type, id, name }]
function ForwardModal({ message, chats, onClose, onSend }) {
  const [picked, setPicked] = useState([]); // chat keys
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (key) =>
    setPicked((old) =>
      old.includes(key) ? old.filter((k) => k !== key) : old.length < MAX_TARGETS ? [...old, key] : old
    );

  const shown = chats.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));

  const send = async () => {
    setSending(true);
    setError('');
    const targets = chats.filter((c) => picked.includes(c.key)).map((c) => ({ type: c.type, id: c.id }));
    const result = await onSend(targets);
    if (result?.error) {
      setError(result.error);
      setSending(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>Forward karo</b>
          <button type="button" onClick={onClose} title="Bandh karo">✕</button>
        </div>

        <div className="forward-preview">{shortText(message)}</div>

        <label className="field">
          <span>
            Kone mokalvu? ({picked.length}/{MAX_TARGETS})
          </span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Naam shodho..." autoFocus />
        </label>

        <div className="pick-list">
          {shown.length === 0 && <p className="hint">Koi chat mali nahi</p>}
          {shown.map((c) => (
            <label key={c.key} className={'pick-row' + (picked.includes(c.key) ? ' on' : '')}>
              <input type="checkbox" checked={picked.includes(c.key)} onChange={() => toggle(c.key)} />
              <span className={'avatar sm' + (c.type === 'group' ? ' group' : '')}>{c.name[0].toUpperCase()}</span>
              <span>{c.name}</span>
              {c.type === 'group' && <small className="pick-tag">Group</small>}
            </label>
          ))}
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-primary" disabled={!picked.length || sending} onClick={send}>
            {sending ? 'Mokli rahya chhiye...' : `Mokalo${picked.length ? ` (${picked.length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ForwardModal;
