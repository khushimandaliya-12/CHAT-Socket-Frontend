import { COLORS, SIZES } from '../../utils/board';

// Rang, pen ni jadai, undo ane clear (Doodle popup ane "Draw together" banne ma)
function DrawTools({ color, onColor, size, onSize, onUndo, onClear, canUndo = true, canClear = true }) {
  return (
    <div className="doodle-tools">
      <div className="doodle-colors">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={'doodle-color' + (color === c ? ' on' : '')}
            style={{ background: c }}
            onClick={() => onColor(c)}
            aria-label={c === '#ffffff' ? 'Eraser (white)' : `Color ${c}`}
            title={c === '#ffffff' ? 'Eraser' : undefined}
          />
        ))}
      </div>
      <div className="doodle-sizes">
        {SIZES.map((s) => (
          <button key={s} type="button" className={size === s ? 'on' : ''} onClick={() => onSize(s)} aria-label={`Brush size ${s}`}>
            <span style={{ width: s * 1.6, height: s * 1.6 }} />
          </button>
        ))}
        <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          ↶
        </button>
        <button type="button" onClick={onClear} disabled={!canClear} title="Clear" aria-label="Clear">
          🗑️
        </button>
      </div>
    </div>
  );
}

export default DrawTools;
