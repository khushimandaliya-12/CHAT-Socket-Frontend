import { useEffect, useRef, useState } from 'react';

const COLORS = ['#111827', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
const SIZES = [3, 6, 12];
const SIZE = 600; // canvas na pixel (CSS ma nanu dekhay, photo saaf bane)
const MAX_UNDO = 30;

// ✏️ Doodle: aangli / mouse thi doro ane photo (PNG) tarike mokalo. Safed (#fff) = rabar jevu.
function DoodleModal({ onSend, onClose }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const history = useRef([]); // undo mate dar line pehla nu chitra
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [empty, setEmpty] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const ctx = () => canvasRef.current.getContext('2d');

  // Safed background (PNG paardarshak na rahe)
  const clearCanvas = () => {
    const c = ctx();
    c.fillStyle = '#fff';
    c.fillRect(0, 0, SIZE, SIZE);
  };

  useEffect(() => {
    clearCanvas();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Screen nu bindu -> canvas na pixel (canvas CSS ma nanu/motu dekhay)
  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };

  const line = (from, to) => {
    const c = ctx();
    c.strokeStyle = color;
    c.lineWidth = size * 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.stroke();
  };

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    history.current = [...history.current.slice(-MAX_UNDO + 1), ctx().getImageData(0, 0, SIZE, SIZE)];
    drawing.current = true;
    last.current = point(e);
    line(last.current, last.current); // ek click = bindu
    setEmpty(false);
  };
  const onMove = (e) => {
    if (!drawing.current) return;
    const p = point(e);
    line(last.current, p);
    last.current = p;
  };
  const onUp = () => {
    drawing.current = false;
  };

  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    ctx().putImageData(prev, 0, 0);
    if (!history.current.length) setEmpty(true);
  };

  const clearAll = () => {
    history.current = [...history.current.slice(-MAX_UNDO + 1), ctx().getImageData(0, 0, SIZE, SIZE)];
    clearCanvas();
    setEmpty(true);
  };

  const send = () => {
    setSending(true);
    setError('');
    canvasRef.current.toBlob(async (blob) => {
      const err = blob ? await onSend(new File([blob], `doodle-${Date.now()}.png`, { type: 'image/png' })) : 'Could not save drawing';
      setSending(false);
      if (err) setError(err);
      else onClose();
    }, 'image/png');
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal doodle-modal" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">✏️ Doodle</b>
        <canvas
          ref={canvasRef}
          className="doodle-canvas"
          width={SIZE}
          height={SIZE}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <div className="doodle-tools">
          <div className="doodle-colors">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={'doodle-color' + (color === c ? ' on' : '')}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c === '#ffffff' ? 'Eraser (white)' : `Color ${c}`}
                title={c === '#ffffff' ? 'Eraser' : undefined}
              />
            ))}
          </div>
          <div className="doodle-sizes">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                className={size === s ? 'on' : ''}
                onClick={() => setSize(s)}
                aria-label={`Brush size ${s}`}
              >
                <span style={{ width: s * 1.6, height: s * 1.6 }} />
              </button>
            ))}
            <button type="button" onClick={undo} title="Undo (Ctrl+Z)" aria-label="Undo">
              ↶
            </button>
            <button type="button" onClick={clearAll} title="Clear" aria-label="Clear">
              🗑️
            </button>
          </div>
        </div>
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={send} disabled={empty || sending}>
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DoodleModal;
