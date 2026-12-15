import { useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';
import { formatSize, fileIcon } from '../../utils/file';

const when = (d) => new Date(d).toLocaleDateString([], { dateStyle: 'medium' });

// 🗂️ Files: uploads ketli jagya roke che, moti file, ane na vaparati file saaf karo
function AdminFiles() {
  const { data, error, loading, reload } = useAdminFetch('/admin/files');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);

  const cleanup = async () => {
    if (
      !window.confirm(
        `Delete ${data.unused_count} unused files (${formatSize(data.unused_bytes)})? This can't be undone.`,
      )
    )
      return;
    setBusy(true);
    const { data: res, error: err } = await adminAction('/admin/files/cleanup');
    setBusy(false);
    setResult(err || `Deleted ${res.deleted} files, freed ${formatSize(res.freed_bytes)} ✓`);
    reload();
  };

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Files & storage</h2>
      </div>
      {error && <p className="form-error">{error}</p>}
      {loading && !data && <p className="hint">Loading...</p>}
      {data && (
        <>
          <div className="stat-tiles">
            <div className="stat-tile">
              <small>Total storage</small>
              <b>{formatSize(data.total_bytes)}</b>
            </div>
            <div className="stat-tile">
              <small>Unused files (older than 1 day)</small>
              <b>{data.unused_count}</b>
              <span>{formatSize(data.unused_bytes)}</span>
            </div>
          </div>
          <div className="admin-card">
            <div className="admin-section-head">
              <h3>Clean up</h3>
              <button
                type="button"
                className="btn-danger-ghost"
                onClick={cleanup}
                disabled={busy || !data.unused_count}
              >
                {busy ? 'Cleaning...' : 'Delete unused files'}
              </button>
            </div>
            <small className="hint">
              Unused = not in any message, sticker or profile/group photo. Files newer than 1 day are kept (they may be
              about to be sent).
            </small>
            {result && <p className="admin-notice">{result}</p>}
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>File (biggest first)</th>
                  <th className="num">Size</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.files.map((f) => (
                  <tr key={f.name}>
                    <td className="admin-file">
                      {fileIcon(f.name, '')} {f.name}
                    </td>
                    <td className="num">{formatSize(f.size)}</td>
                    <td>{when(f.mtime)}</td>
                    <td>{f.used ? <span className="tag good">In use</span> : <span className="tag">Unused</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminFiles;
