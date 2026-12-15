import useAdminFetch from './useAdminFetch';
import BarChart from './BarChart';
import { formatSize } from '../../utils/file';

// 📊 Dashboard: aakhi app ek nazar ma (nana aankda + 7 divas no chart)
function AdminDashboard({ onOpenTab }) {
  const { data, error, loading, reload } = useAdminFetch('/admin/stats');

  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <p className="hint">{loading ? 'Loading...' : ''}</p>;

  const tiles = [
    { label: 'Total users', value: data.users, sub: `+${data.new_users_today} today` },
    { label: 'Online now', value: data.online, sub: 'connected right now', live: true },
    { label: 'Messages today', value: data.messages_today },
    { label: 'Groups', value: data.groups },
    { label: 'Storage used', value: formatSize(data.storage_bytes), sub: `${data.file_count} files` },
    {
      label: 'Open reports',
      value: data.open_reports,
      sub: data.open_reports ? 'Needs review →' : 'All clear',
      tab: 'reports',
    },
  ];

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Dashboard</h2>
        <button type="button" className="btn-ghost" onClick={reload} disabled={loading}>
          ↻ Refresh
        </button>
      </div>
      <div className="stat-tiles">
        {tiles.map((t) => (
          <button
            key={t.label}
            type="button"
            className={'stat-tile' + (t.tab ? ' clickable' : '')}
            onClick={t.tab ? () => onOpenTab(t.tab) : undefined}
            disabled={!t.tab}
          >
            <small>{t.label}</small>
            <b>
              {t.live && <span className="live-dot" aria-hidden="true" />}
              {t.value}
            </b>
            {t.sub && <span>{t.sub}</span>}
          </button>
        ))}
      </div>
      <div className="admin-card">
        <h3>Messages · last 7 days</h3>
        <BarChart data={data.messages_last_7_days} />
      </div>
    </div>
  );
}

export default AdminDashboard;
