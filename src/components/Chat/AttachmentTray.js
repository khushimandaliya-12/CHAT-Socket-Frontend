import { fileIcon, formatSize } from '../../utils/file';

// Mokalva mate pasand kareli file o (haju mokli nathi). Dar file ma:
// photo hoy to nani photo, nahi to icon; naam, size, upload progress bar ane ✕ button.
//   items = [{ id, file, preview, progress, error }]
//   allowViewOnce = private chat: photo par "①" (ek j vaar khule) chalu/bandh, onToggleViewOnce(id)
function AttachmentTray({ items, uploading, onRemove, allowViewOnce, onToggleViewOnce }) {
  if (!items.length) return null;

  return (
    <div className="attach-tray">
      {items.map((it) => (
        <div key={it.id} className={'attach-item' + (it.error ? ' has-error' : '')}>
          {it.preview ? (
            <img className="attach-thumb" src={it.preview} alt={it.file.name} />
          ) : (
            <span className="attach-thumb attach-icon">{fileIcon(it.file.name, it.file.type)}</span>
          )}
          <div className="attach-info">
            <b title={it.file.name}>{it.file.name}</b>
            <small>{it.error || formatSize(it.file.size)}</small>
            {it.progress !== null && (
              <div className="progress">
                <div className="progress-bar" style={{ width: `${it.progress}%` }} />
              </div>
            )}
          </div>
          {allowViewOnce && !uploading && it.file.type.startsWith('image/') && (
            <button
              type="button"
              className={'attach-view-once' + (it.viewOnce ? ' on' : '')}
              onClick={() => onToggleViewOnce(it.id)}
              aria-pressed={Boolean(it.viewOnce)}
              title={it.viewOnce ? 'View once: on' : 'View once (opens only one time)'}
            >
              ①
            </button>
          )}
          {!uploading && (
            <button type="button" className="attach-remove" onClick={() => onRemove(it.id)} title="Remove">
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default AttachmentTray;
