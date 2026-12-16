import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import Avatar from './Avatar';
import { shortText } from './MessageItem';

const when = (t) =>
  t ? new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

// Message info: private ma Sent / Delivered / Seen samay, group ma kone kyare vanchyo
function MessageInfoModal({ message, nameOf, onClose }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch(`/messages/${message.id}/info`)
      .then(setInfo)
      .catch((err) => setError(err.message));
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [message.id, onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>Message info</b>
          <button type="button" onClick={onClose} title="Close">
            ✕
          </button>
        </div>
        <div className="forward-preview">{shortText(message)}</div>

        {error && <p className="form-error">{error}</p>}
        {!info && !error && <p className="hint">Loading...</p>}

        {info?.type === 'user' && (
          <div className="info-list">
            <div className="info-row">
              <span className="ticks seen">✓✓</span>
              <b>Seen</b>
              <small>{when(info.seen_at)}</small>
            </div>
            <div className="info-row">
              <span className="ticks delivered">✓✓</span>
              <b>Delivered</b>
              <small>{when(info.delivered_at)}</small>
            </div>
            <div className="info-row">
              <span className="ticks sent">✓</span>
              <b>Sent</b>
              <small>{when(info.sent_at)}</small>
            </div>
          </div>
        )}

        {info?.type === 'group' && (
          <div className="info-list">
            <h4 className="panel-title">✓✓ Read by ({info.read.length})</h4>
            {info.read.length === 0 && <p className="hint">No one has read it yet</p>}
            {info.read.map((m) => (
              <div key={m.id} className="member-row">
                <Avatar name={nameOf(m.id, m.name)} url={m.avatar_url} size="sm" />
                <span className="member-name">{nameOf(m.id, m.name)}</span>
                <small className="info-time">{when(m.read_at)}</small>
              </div>
            ))}
            {info.unread.length > 0 && (
              <>
                <h4 className="panel-title muted">Not read yet ({info.unread.length})</h4>
                {info.unread.map((m) => (
                  <div key={m.id} className="member-row">
                    <Avatar name={nameOf(m.id, m.name)} url={m.avatar_url} size="sm" />
                    <span className="member-name">{nameOf(m.id, m.name)}</span>
                  </div>
                ))}
              </>
            )}
            <small className="hint">Sent: {when(info.sent_at)}</small>
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageInfoModal;
