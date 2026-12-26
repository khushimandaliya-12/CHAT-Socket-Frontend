import { useEffect, useRef, useState } from 'react';
import useSharedBoard from '../../hooks/useSharedBoard';
import { BOARD_SIZE, COLORS, SIZES } from '../../utils/board';
import DrawTools from '../Chat/DrawTools';

const percent = (n) => `${(n / BOARD_SIZE) * 100}%`;

// 🎨 Banne nu ek j board + samne vala ni aangli naam sathe
function SharedBoard({ board, me, peerName, disabled, onSend, onNotice, onFull }) {
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [sending, setSending] = useState(false);
  const { canvasProps, peerPoint, empty, canUndo, undo, clear, toFile } = useSharedBoard({
    board,
    me,
    color,
    size,
    disabled,
    onFull,
    onCleared: () => onNotice(`${peerName} cleared the board`),
  });

  const undoRef = useRef(undo);
  undoRef.current = undo;
  useEffect(() => {
    const onKey = (e) => (e.ctrlKey || e.metaKey) && e.key === 'z' && undoRef.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const send = async () => {
    setSending(true);
    const file = await toFile();
    const error = file ? await onSend(file) : 'Could not save drawing';
    setSending(false);
    onNotice(error || 'Drawing sent to the chat');
  };

  return (
    <div className="together-body board">
      <div className="board-area">
        <canvas className={'board-canvas' + (disabled ? ' off' : '')} {...canvasProps} />
        {peerPoint && (
          <span className="peer-pointer" style={{ left: percent(peerPoint.x), top: percent(peerPoint.y) }}>
            <i style={peerPoint.color && peerPoint.color !== '#ffffff' ? { background: peerPoint.color } : undefined} />
            {peerName}
          </span>
        )}
      </div>
      <DrawTools
        color={color}
        onColor={setColor}
        size={size}
        onSize={setSize}
        onUndo={undo}
        onClear={clear}
        canUndo={canUndo && !disabled}
        canClear={!empty && !disabled}
      />
      <button type="button" className="btn-primary" onClick={send} disabled={empty || sending || disabled}>
        {sending ? 'Sending...' : 'Send to chat'}
      </button>
    </div>
  );
}

export default SharedBoard;
