import { useEffect } from 'react';
import { fileUrl } from '../../utils/file';

// Photo ne aakhi screen par moti batave. ← → thi aagal-paachhal, Esc thi bandh.
//   images = photo vala badha messages, index = atyare kai photo khuli che
function Lightbox({ images, index, onChange, onClose }) {
  const current = images[index];
  const hasPrev = index > 0;
  const hasNext = index < images.length - 1;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onChange(index - 1);
      if (e.key === 'ArrowRight' && hasNext) onChange(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, hasPrev, hasNext, onChange, onClose]);

  if (!current) return null;
  const url = fileUrl(current.file_url);

  return (
    <div className="lightbox" onClick={onClose}>
      {/* andar click thi bandh na thay, fakt kali jagya par click thi */}
      <div className="lightbox-top" onClick={(e) => e.stopPropagation()}>
        <span>
          {current.file_name} ({index + 1}/{images.length})
        </span>
        <a href={url} download={current.file_name} title="Download">⬇</a>
        <button type="button" onClick={onClose} title="Bandh karo (Esc)">✕</button>
      </div>
      {hasPrev && (
        <button
          type="button"
          className="lightbox-nav prev"
          onClick={(e) => {
            e.stopPropagation();
            onChange(index - 1);
          }}
        >
          ‹
        </button>
      )}
      <img src={url} alt={current.file_name} onClick={(e) => e.stopPropagation()} />
      {hasNext && (
        <button
          type="button"
          className="lightbox-nav next"
          onClick={(e) => {
            e.stopPropagation();
            onChange(index + 1);
          }}
        >
          ›
        </button>
      )}
    </div>
  );
}

export default Lightbox;
