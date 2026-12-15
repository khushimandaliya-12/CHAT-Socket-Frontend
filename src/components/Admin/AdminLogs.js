import { useState } from 'react';
import useAdminFetch from './useAdminFetch';

const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'medium' });

// Action nu saral naam ane icon
const ACTIONS = {
  login: '✅ Login',
  login_failed: '❌ Wrong password',
  account_locked: '🔒 Account locked',
  forgot_password: '🔑 Password reset (by email code)',
  email_verified: '📧 Email verified',
  register: '🆕 Registered',
  ban: '⛔ Ban',
  unban: '♻️ Unban',
  force_logout: '🚪 Logged out (by admin)',
  reset_password: '🔑 Password reset',
  make_admin: '🛡️ Made admin',
  remove_admin: '👤 Removed admin',
  delete_group: '🗑️ Group deleted',
  delete_reported_message: '🗑️ Reported message deleted',
  dismiss_report: '🙈 Report dismissed',
  announcement: '📢 Announcement',
  clear_announcement: '📢 Announcement removed',
  file_cleanup: '🧹 File cleanup',
  settings: '⚙️ Settings changed',
};
const FILTERS = ['', 'login', 'login_failed', 'account_locked', 'register', 'ban', 'reset_password', 'settings'];

// 📜 Activity log: kone, kyare, shu karyu (chhella 300)
function AdminLogs() {
  const [action, setAction] = useState('');
  const { data, error, loading, reload } = useAdminFetch(`/admin/logs${action ? `?action=${action}` : ''}`);

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Activity log</h2>
        <button type="button" className="btn-ghost" onClick={reload} disabled={loading}>
          ↻ Refresh
        </button>
      </div>
      <div className="admin-tabs-inline wrap">
        {FILTERS.map((f) => (
          <button key={f || 'all'} type="button" className={action === f ? 'on' : ''} onClick={() => setAction(f)}>
            {f ? ACTIONS[f] : 'All'}
          </button>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}
      {loading && !data && <p className="hint">Loading...</p>}
      {data?.length === 0 && <p className="hint">Nothing logged yet.</p>}
      {data?.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
                <th>Detail</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {data.map((l) => (
                <tr key={l.id} className={['login_failed', 'account_locked'].includes(l.action) ? 'warn' : ''}>
                  <td>{when(l.created_at)}</td>
                  <td>{l.user_name || '—'}</td>
                  <td>{ACTIONS[l.action] || l.action}</td>
                  <td className="admin-detail">{l.detail || ''}</td>
                  <td className="admin-ip">{l.ip || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminLogs;
