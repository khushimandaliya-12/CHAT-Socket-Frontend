import { useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import AdminDashboard from '../../components/Admin/AdminDashboard';
import AdminUsers from '../../components/Admin/AdminUsers';
import AdminGroups from '../../components/Admin/AdminGroups';
import AdminReports from '../../components/Admin/AdminReports';
import AdminAnnouncement from '../../components/Admin/AdminAnnouncement';
import AdminFiles from '../../components/Admin/AdminFiles';
import AdminLogs from '../../components/Admin/AdminLogs';
import AdminSettings from '../../components/Admin/AdminSettings';

const TABS = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'users', label: 'Users', icon: '👤' },
  { key: 'groups', label: 'Groups', icon: '👥' },
  { key: 'reports', label: 'Reports', icon: '🚩' },
  { key: 'announcement', label: 'Announcement', icon: '📢' },
  { key: 'files', label: 'Files', icon: '🗂️' },
  { key: 'logs', label: 'Activity log', icon: '📜' },
  { key: 'settings', label: 'Settings', icon: '⚙️' },
];

// 🛡️ Admin panel (fakt admin role vala; server dar API par pan tapase che).
// Dabi baju tab, jamni baju e tab nu kaam. "← Back to chat" thi pacha chat ma.
function AdminPanel({ me, onBack }) {
  const [tab, setTab] = useState('dashboard');
  useBackClose(true, onBack); // phone nu back: pehla dashboard, pachhi chat
  useBackClose(tab !== 'dashboard', () => setTab('dashboard'));

  return (
    <div className="admin-app">
      <aside className="admin-nav">
        <div className="admin-brand">
          🛡️ <b>Admin</b>
        </div>
        <nav>
          {TABS.map((t) => (
            <button key={t.key} type="button" className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
              <span aria-hidden="true">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <button type="button" className="admin-back" onClick={onBack}>
          ← Back to chat
        </button>
      </aside>
      <main className="admin-main">
        {tab === 'dashboard' && <AdminDashboard onOpenTab={setTab} />}
        {tab === 'users' && <AdminUsers me={me} />}
        {tab === 'groups' && <AdminGroups />}
        {tab === 'reports' && <AdminReports />}
        {tab === 'announcement' && <AdminAnnouncement />}
        {tab === 'files' && <AdminFiles />}
        {tab === 'logs' && <AdminLogs />}
        {tab === 'settings' && <AdminSettings />}
      </main>
    </div>
  );
}

export default AdminPanel;
