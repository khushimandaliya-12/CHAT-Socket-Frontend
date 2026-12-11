import { useState } from 'react';
import { fileIcon, fileKind, fileUrl, formatSize } from '../../utils/file';

const TABS = [
  { key: 'image', label: 'Photos' },
  { key: 'media', label: 'Audio/Video' },
  { key: 'file', label: 'Files' },
];

// Aa chat ma mokleli badhi photo / audio-video / file ek jagya e (navi upar)
function MediaPanel({ user, messages, onOpenImage, onClose }) {
  const [tab, setTab] = useState('image');

  const withFiles = messages.filter((m) => m.file_url).reverse();
  const byTab = {
    image: withFiles.filter((m) => fileKind(m.file_type) === 'image'),
    media: withFiles.filter((m) => ['audio', 'video'].includes(fileKind(m.file_type))),
    file: withFiles.filter((m) => fileKind(m.file_type) === 'file'),
  };
  const list = byTab[tab];
  const date = (t) => new Date(t).toLocaleDateString();

  return (
    <aside className="media-panel">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Bandh karo">✕</button>
        <b>{user.name} - media</b>
      </div>
      <div className="media-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={tab === t.key ? 'active' : ''}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({byTab[t.key].length})
          </button>
        ))}
      </div>

      <div className="media-body">
        {list.length === 0 && <p className="hint">Haju kai mokalyu nathi</p>}

        {tab === 'image' && (
          <div className="media-grid">
            {list.map((m) => (
              <button key={m.id} type="button" onClick={() => onOpenImage(m)}>
                <img src={fileUrl(m.file_url)} alt={m.file_name} loading="lazy" />
              </button>
            ))}
          </div>
        )}

        {tab !== 'image' &&
          list.map((m) => (
            <a
              key={m.id}
              className="media-row"
              href={fileUrl(m.file_url)}
              target="_blank"
              rel="noreferrer"
              download={m.file_name}
            >
              <span className="msg-file-icon">{fileIcon(m.file_name, m.file_type)}</span>
              <span className="msg-file-info">
                <b>{m.file_name}</b>
                <small>
                  {formatSize(m.file_size)} · {date(m.created_at)}
                </small>
              </span>
            </a>
          ))}
      </div>
    </aside>
  );
}

export default MediaPanel;
