import { useEffect } from 'react';

// Delete popup (ek ke ghana message):
//   "Delete for me"       -> hammesha
//   "Delete for everyone" -> badha pasand karela message MARA hoy ane delete na thayela hoy to j
function DeleteModal({ messages, meId, onClose, onDelete }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const count = messages.length;
  const canDeleteForEveryone = messages.every((m) => m.sender_id === meId && !m.deleted_at);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">{count > 1 ? `Delete ${count} messages?` : 'Delete message?'}</b>
        <div className="delete-options">
          {canDeleteForEveryone && (
            <button type="button" className="btn-danger" onClick={() => onDelete(true)}>
              Delete for everyone
            </button>
          )}
          <button type="button" className="btn-danger-ghost" onClick={() => onDelete(false)}>
            Delete for me
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteModal;
