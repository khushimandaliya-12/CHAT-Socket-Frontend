import { useEffect, useRef, useState } from 'react';
import { apiUpload } from '../../services/api';

// Photo mathi sticker banavo: aakar (gol / khuna gol / aakhu), zoom, khasedvu (drag),
// safed border ane niche lakhan (meme jevu). Browser ma j 512x512 webp bane, pachhi /stickers par jaay.
const SIZE = 512;
const PAD = 22; // border mate jagya
const SHAPES = [
  { key: 'circle', label: '⚪ Circle' },
  { key: 'rounded', label: '▢ Rounded' },
  { key: 'full', label: '🖼️ Full' },
];

// Aakar no rasto (clip / border mate)
function shapePath(ctx, shape) {
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - PAD, 0, Math.PI * 2);
  else ctx.roundRect(PAD, PAD, SIZE - PAD * 2, SIZE - PAD * 2, shape === 'rounded' ? 90 : 28);
}

function draw(canvas, img, { shape, zoom, offset, border, caption }) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);
  if (!img) return;

  // Photo: "full" ma aakho photo dekhay (contain), baki ma aakar bharay (cover)
  const inner = SIZE - PAD * 2;
  const base = shape === 'full' ? Math.min(inner / img.width, inner / img.height) : Math.max(inner / img.width, inner / img.height);
  const s = base * zoom;
  const w = img.width * s;
  const h = img.height * s;
  const x = (SIZE - w) / 2 + offset.x;
  const y = (SIZE - h) / 2 + offset.y;

  if (border && shape !== 'full') {
    // halko padchhayo + safed border (sticker jevu)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    shapePath(ctx, shape);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (shape !== 'full') {
    shapePath(ctx, shape);
    ctx.clip();
  }
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();

  if (border && shape !== 'full') {
    shapePath(ctx, shape);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }

  const text = caption.trim().toUpperCase();
  if (text) {
    let size = 72;
    ctx.font = `900 ${size}px Nunito, Impact, sans-serif`;
    while (ctx.measureText(text).width > SIZE - 60 && size > 26) {
      size -= 4;
      ctx.font = `900 ${size}px Nunito, Impact, sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(6, size / 6);
    ctx.strokeStyle = '#111';
    ctx.strokeText(text, SIZE / 2, SIZE - PAD - 18);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, SIZE / 2, SIZE - PAD - 18);
  }
}

// Canvas -> File (webp, moti hoy to quality ochhi; webp na chale to png)
async function toFile(canvas) {
  const blobOf = (type, q) => new Promise((r) => canvas.toBlob(r, type, q));
  for (const q of [0.92, 0.8, 0.65]) {
    const b = await blobOf('image/webp', q);
    if (b?.type === 'image/webp' && b.size <= 1024 * 1024) return new File([b], 'sticker.webp', { type: 'image/webp' });
  }
  const png = await blobOf('image/png');
  return new File([png], 'sticker.png', { type: 'image/png' });
}

function StickerMaker({ file, onClose, onSaved }) {
  const canvasRef = useRef(null);
  const [img, setImg] = useState(null);
  const [shape, setShape] = useState('circle');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [border, setBorder] = useState(true);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const drag = useRef(null);

  // Photo load
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.onerror = () => setError('This image could not be opened');
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Koi pan setting badlay -> fari dorvo
  useEffect(() => {
    draw(canvasRef.current, img, { shape, zoom, offset, border, caption });
  }, [img, shape, zoom, offset, border, caption]);

  // Preview par mouse/aangli thi photo khasedo (canvas 512 che pan nanu dekhay, etle scale)
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: offset, scale: SIZE / e.currentTarget.clientWidth };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    setOffset({ x: d.start.x + (e.clientX - d.x) * d.scale, y: d.start.y + (e.clientY - d.y) * d.scale });
  };
  const onPointerUp = () => (drag.current = null);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const out = await toFile(canvasRef.current);
      const sticker = await apiUpload('/stickers', out);
      onSaved(sticker);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal sticker-maker">
        <div className="modal-head">
          <b>Make a sticker</b>
          <button type="button" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="sticker-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          title="Drag to move the photo"
        />

        <div className="seg">
          {SHAPES.map((s) => (
            <button key={s.key} type="button" className={shape === s.key ? 'on' : ''} onClick={() => setShape(s.key)}>
              {s.label}
            </button>
          ))}
        </div>

        <label className="field">
          Zoom
          <input type="range" min="0.5" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
        <label className="field">
          Text (optional)
          <input value={caption} maxLength={30} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. LOL, Good night" />
        </label>
        <label className="setting-row">
          White border
          <input type="checkbox" checked={border} disabled={shape === 'full'} onChange={(e) => setBorder(e.target.checked)} />
        </label>

        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={!img || saving}>
            {saving ? 'Saving...' : 'Save sticker'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default StickerMaker;
