import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { StarIcon } from './Icons';
import { shortText } from './MessageItem';

// Badha starred (save karela) message. Click -> e chat khule ane message par jaay.
function StarredPanel({ me, onOpen, onClose }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/messages/starred')
      .then(setList)
      .catch((err) => setError(err.message));
  }, []);

  const when = (t) => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' });

  return (
    <div className="side-overlay">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Pachha">
          ←
        </button>
        <b>Starred messages</b>
      </div>
      <div className="media-body">
        {error && <p className="form-error">{error}</p>}
        {!list && !error && <p className="hint">Lavi rahya chhiye...</p>}
        {list?.length === 0 && (
          <p className="hint empty-star">
            <StarIcon /> Koi message par "⋯ → Star" karo, e ahiya dekhase
          </p>
        )}
        {list?.map((m) => (
          <button key={m.id} type="button" className="starred-row" onClick={() => onOpen(m)}>
            <span className="starred-top">
              <b>{m.sender_id === me.id ? 'Tame' : m.sender_name}</b>
              <span>
                {m.chat.type === 'group' ? `@ ${m.chat.name}` : m.sender_id === me.id ? `→ ${m.chat.name}` : ''}
              </span>
              <small>{when(m.created_at)}</small>
            </span>
            <span className="starred-text">{shortText(m)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default StarredPanel;
