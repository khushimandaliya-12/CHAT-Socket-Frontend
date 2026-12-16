import { useCallback, useEffect, useState } from 'react';
import socket from '../../services/socket';
import { apiFetch } from '../../services/api';
import Avatar from './Avatar';
import { PhoneIcon, TrashIcon, VideoIcon } from './Icons';

// Status -> lakhan ane rang
const STATUS = {
  completed: { label: '', missed: false },
  missed: { label: 'Missed', missed: true },
  declined: { label: 'Declined', missed: false },
  no_answer: { label: 'No answer', missed: false },
  busy: { label: 'Busy', missed: false },
  cancelled: { label: 'Cancelled', missed: false },
};

// 135 -> "2:15", 3725 -> "1:02:05"
const duration = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

// "Today 4:05 PM" / "Yesterday 9:10 AM" / "12 Dec, 4:05 PM"
const when = (t) => {
  const d = new Date(t);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const days = Math.floor((new Date(new Date().toDateString()) - new Date(d.toDateString())) / 86400000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`;
};

// Call history: kone / kyare / ketli var / upadyo ke missed.
// Dar line par: fari call (📞 / 🎥) ane 🗑️ delete. Upar "Clear all".
// Delete fakt MARI history mathi thay, samne vala ni history ma rahe.
function CallHistoryPanel({ nameOf, onClose, onCallUser, onCallGroup, busy }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all | missed

  const load = useCallback(() => {
    apiFetch('/calls')
      .then(setList)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
    socket.on('call:log-added', load); // call puro thay ke turant navi line
    return () => socket.off('call:log-added', load);
  }, [load]);

  const remove = async (c) => {
    setList((old) => old.filter((x) => x.id !== c.id)); // turant kadho, pachhi server
    try {
      await apiFetch(`/calls/${c.id}`, { method: 'DELETE' });
    } catch (err) {
      setError(err.message);
      load();
    }
  };

  const clearAll = async () => {
    if (!window.confirm('Clear your whole call history? (It stays in other people\'s history)')) return;
    try {
      await apiFetch('/calls', { method: 'DELETE' });
      setList([]);
    } catch (err) {
      setError(err.message);
    }
  };

  const shown = (list || []).filter((c) => filter === 'all' || c.status === 'missed');

  return (
    <div className="side-overlay call-history">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Back">
          ←
        </button>
        <b>Calls</b>
        {list?.length > 0 && (
          <button type="button" className="clear-calls" onClick={clearAll} title="Clear call history">
            Clear all
          </button>
        )}
      </div>

      <div className="call-filters">
        <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          All
        </button>
        <button type="button" className={filter === 'missed' ? 'active' : ''} onClick={() => setFilter('missed')}>
          Missed
        </button>
      </div>

      <div className="media-body no-pad">
        {error && <p className="form-error padded">{error}</p>}
        {!list && !error && <p className="hint">Loading...</p>}
        {list && shown.length === 0 && (
          <p className="hint call-empty">
            📞 {filter === 'missed' ? 'No missed calls' : 'No calls yet. Start one from any chat with 📞 or 🎥'}
          </p>
        )}
        {shown.map((c) => {
          const who = c.group || c.peer;
          const name = c.group ? c.group.name : c.peer && nameOf(c.peer.id, c.peer.name);
          const s = STATUS[c.status] || STATUS.completed;
          const arrow = c.direction === 'out' ? '↗' : '↙';
          return (
            <div key={c.id} className={'call-row' + (s.missed ? ' missed' : '')}>
              <Avatar name={name || 'Deleted'} url={who?.avatar_url} group={Boolean(c.group)} />
              <div className="call-row-info">
                <b>{name || 'Deleted user'}</b>
                <small>
                  <span className={'call-arrow ' + c.direction}>{arrow}</span>
                  {c.type === 'video' ? '🎥' : '📞'} {c.group ? 'Group · ' : ''}
                  {s.label || (c.direction === 'out' ? 'Outgoing' : 'Incoming')}
                  {c.duration_sec > 0 && ` · ${duration(c.duration_sec)}`}
                </small>
                <small className="call-when">{when(c.created_at)}</small>
              </div>
              <div className="call-row-actions">
                {who && (
                  <button
                    type="button"
                    disabled={busy}
                    title={c.type === 'video' ? 'Video call again' : 'Call again'}
                    onClick={() => (c.group ? onCallGroup(c.group, c.type) : onCallUser(c.peer, c.type))}
                  >
                    {c.type === 'video' ? <VideoIcon /> : <PhoneIcon />}
                  </button>
                )}
                <button type="button" className="danger" onClick={() => remove(c)} title="Delete from my history">
                  <TrashIcon />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CallHistoryPanel;
