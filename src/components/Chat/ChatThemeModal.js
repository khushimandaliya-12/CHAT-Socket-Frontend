import { useEffect } from 'react';
import { WALLPAPERS } from '../../utils/wallpaper';

// "Chat theme" popup: aa chat no wallpaper rang pasand karo (click karta j lagu thay)
function ChatThemeModal({ chatName, value, onChange, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">Chat theme</b>
        <small className="wall-hint">For "{chatName}" on this device only</small>
        <div className="wall-grid">
          {WALLPAPERS.map((w) => (
            <button
              key={w.key}
              type="button"
              className={`wall-option wall-${w.key}` + (value === w.key ? ' on' : '')}
              onClick={() => onChange(w.key)}
              aria-pressed={value === w.key}
            >
              <span className="wall-preview" />
              {w.name}
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}

export default ChatThemeModal;
