import { useEffect } from 'react';

// Delete popup: "Mara mate" badha message par, "Badha mate" fakt potana (delete na thayela) par
function DeleteModal({ message, mine, onClose, onDelete }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const canDeleteForEveryone = mine && !message.deleted_at;

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">Delete message?</b>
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
