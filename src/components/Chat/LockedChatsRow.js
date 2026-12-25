import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';

// Sidebar ma "🔒 Locked chats" ni line, jamni baju ⋮ -> Hide, athva chhupayeli hoy (search thi khuli) to Unhide
function LockedChatsRow({ hidden, onOpen, onHide, onUnhide }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  useBackClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="locked-row">
      <button type="button" className="archived-row" onClick={onOpen}>
        🔒 Locked chats
      </button>
      <div className="menu-wrap" ref={wrapRef}>
        <button
          type="button"
          className="locked-row-menu"
          onClick={() => setOpen((v) => !v)}
          title="Locked chats menu"
          aria-label="Locked chats menu"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          ⋮
        </button>
        {open && (
          <div className="msg-menu side-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                (hidden ? onUnhide : onHide)();
              }}
            >
              {hidden ? '👁️ Unhide locked chats' : '🙈 Hide locked chats'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default LockedChatsRow;
