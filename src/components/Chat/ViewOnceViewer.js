import { useEffect } from 'react';

// View once photo: aakhi screen par ek j vaar. Bandh karo etle photo gai (blob URL pan saaf).
// Jamni click (save) ane kheñchvanu bandh - pura rakshan nathi (screenshot thay), pan sahelu save na thay.
function ViewOnceViewer({ url, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // Bandh thay (unmount) tyare j photo memory mathi saaf
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  return (
    <div className="view-once-viewer" onClick={onClose} role="dialog" aria-label="View once photo">
      <div className="view-once-top">
        <span>① View once photo · it disappears when you close it</span>
        <button type="button" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      <img src={url} alt="" draggable={false} onContextMenu={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

export default ViewOnceViewer;
