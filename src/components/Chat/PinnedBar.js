import { useState } from 'react';
import { PinIcon } from './Icons';
import { shortText } from './MessageItem';

// Chat na upar pin karela message. Ghana hoy to click thi vara-farti ane e message sudhi scroll.
function PinnedBar({ pinned, onJump, onUnpin }) {
  const [index, setIndex] = useState(0);
  if (!pinned.length) return null;
  const i = index % pinned.length;
  const m = pinned[i];

  const open = () => {
    onJump(m.id);
    setIndex((x) => x + 1); // biji vaar click -> aagal no pin
  };

  return (
    <div className="pinned-bar">
      <button type="button" className="pinned-main" onClick={open} title="Message par jao">
        <span className="pinned-icon">
          <PinIcon />
        </span>
        <span className="pinned-text">
          <b>Pinned message{pinned.length > 1 ? ` ${i + 1}/${pinned.length}` : ''}</b>
          <span>{shortText(m)}</span>
        </span>
      </button>
      <button type="button" className="pinned-close" onClick={() => onUnpin(m)} title="Unpin">
        ✕
      </button>
    </div>
  );
}

export default PinnedBar;
