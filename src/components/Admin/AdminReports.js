import { useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';

const when = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const STATUSES = [
  { key: 'open', label: 'Open' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'dismissed', label: 'Dismissed' },
];

// Report thayela message nu nanu lakhan (admin ne FAKT report thayelo message j dekhay)
function reportedText(r) {
  if (r.deleted_at) return '🚫 Message deleted';
  if (r.text) return r.text;
  if (r.media_kind) return r.media_kind === 'gif' ? 'GIF' : 'Sticker';
  return r.file_name ? `📎 ${r.file_name}` : '(empty)';
}

// 🚩 Reports: user e karela report, ane admin no nirnay (delete / ban / dismiss)
function AdminReports() {
  const [status, setStatus] = useState('open');
  const { data, error, loading, reload } = useAdminFetch(`/admin/reports?status=${status}`);
  const [actionError, setActionError] = useState('');

  const resolve = async (r, action, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const { error: err } = await adminAction(`/admin/reports/${r.id}/resolve`, 'POST', { action });
    setActionError(err || '');
    reload();
  };

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Reports</h2>
        <div className="admin-tabs-inline">
          {STATUSES.map((s) => (
            <button key={s.key} type="button" className={status === s.key ? 'on' : ''} onClick={() => setStatus(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {(error || actionError) && <p className="form-error">{error || actionError}</p>}
      {loading && !data && <p className="hint">Loading...</p>}
      {data?.length === 0 && <p className="hint">{status === 'open' ? 'No open reports 🎉' : 'Nothing here.'}</p>}

      <div className="report-list">
        {data?.map((r) => (
          <div key={r.id} className="admin-card report-card">
            <div className="report-meta">
              <span>
                🚩 <b>{r.reporter_name}</b> reported <b>{r.sender_name}</b>
                {r.sender_banned && <span className="tag bad">Banned</span>}
              </span>
              <small>
                {r.group_name ? `in ${r.group_name}` : 'in a private chat'} · {when(r.created_at)}
              </small>
            </div>
            <blockquote className="report-message">{reportedText(r)}</blockquote>
            {r.reason && (
              <p className="report-reason">
                <b>Reason:</b> {r.reason}
              </p>
            )}
            {status === 'open' ? (
              <div className="admin-actions">
                <button
                  type="button"
                  className="danger"
                  onClick={() => resolve(r, 'delete_message', 'Delete this message for everyone?')}
                >
                  Delete message
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => resolve(r, 'ban_sender', `Ban ${r.sender_name}?`)}
                >
                  Ban {r.sender_name}
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => resolve(r, 'delete_and_ban', `Delete the message AND ban ${r.sender_name}?`)}
                >
                  Delete + ban
                </button>
                <button type="button" onClick={() => resolve(r, 'dismiss')}>
                  Dismiss
                </button>
              </div>
            ) : (
              <small className="hint">
                {r.status === 'resolved' ? 'Resolved' : 'Dismissed'} by {r.resolved_by_name || '—'} ·{' '}
                {when(r.resolved_at)}
              </small>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminReports;
