import { useEffect } from 'react';

const formatWhen = (iso) =>
  new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Aa chat na mara baki scheduled message: kyare jase, shu jase, ane "Cancel"
function ScheduledListModal({ items, onCancel, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">⏰ Scheduled messages</b>
        {items.length === 0 ? (
          <p className="schedule-empty">Nothing scheduled in this chat.</p>
        ) : (
          <ul className="scheduled-list">
            {items.map((s) => (
              <li key={s.id}>
                <div>
                  <small>{formatWhen(s.send_at)}</small>
                  <p>{s.text}</p>
                </div>
                <button type="button" className="btn-danger-ghost" onClick={() => onCancel(s)}>
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ScheduledListModal;
