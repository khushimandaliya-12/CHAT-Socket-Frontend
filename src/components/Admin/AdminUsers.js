import { useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';
import Avatar from '../Chat/Avatar';

const when = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');

// 👤 Users: search, ban / unban, badhe thi logout, password reset, admin banavo
function AdminUsers({ me }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, error, loading, reload } = useAdminFetch(
    `/admin/users${search ? `?q=${encodeURIComponent(search)}` : ''}`,
  );
  const [notice, setNotice] = useState(null); // { text, error? } athva { temp: 'password', name }

  const act = async (u, path, confirmText, method = 'POST', body) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const { data: res, error: err } = await adminAction(`/admin/users/${u.id}/${path}`, method, body);
    if (err) return setNotice({ text: err, error: true });
    if (res.temp_password) setNotice({ temp: res.temp_password, name: u.name });
    else setNotice({ text: 'Done ✓' });
    reload();
  };

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Users {data && <small>({data.length})</small>}</h2>
        <form
          className="admin-search"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, username, email..." />
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      {notice?.temp && (
        <div className="admin-notice warn">
          New temporary password for <b>{notice.name}</b>: <code>{notice.temp}</code>
          <small>Shown only once. Send it to them privately; they can change it in Security.</small>
          <button type="button" onClick={() => setNotice(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
      {notice?.text && (
        <div className={'admin-notice' + (notice.error ? ' error' : '')}>
          {notice.text}
          <button type="button" onClick={() => setNotice(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
      {loading && !data && <p className="hint">Loading...</p>}

      {data && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Joined</th>
                <th>Last seen</th>
                <th className="num">Messages</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id} className={u.banned_at ? 'banned' : ''}>
                    <td>
                      <div className="admin-user">
                        <Avatar name={u.name} url={u.avatar_url} size="sm" />
                        <span>
                          <b>{u.name}</b>
                          <small className="user-handle">
                            @{u.username}
                            {u.email && ` · ${u.email}`}
                          </small>
                          <span className="admin-tags">
                            {u.role === 'admin' && <span className="tag brand">Admin</span>}
                            {u.online && <span className="tag good">● Online</span>}
                            {u.banned_at && <span className="tag bad">⛔ Banned</span>}
                            {u.locked && <span className="tag bad">🔒 Locked</span>}
                            {self && <span className="tag">You</span>}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td>{when(u.created_at)}</td>
                    <td>{u.online ? 'Now' : when(u.last_seen)}</td>
                    <td className="num">{u.message_count}</td>
                    <td>
                      <div className="admin-actions">
                        {!self &&
                          (u.banned_at ? (
                            <button type="button" onClick={() => act(u, 'unban')}>
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="danger"
                              onClick={() => act(u, 'ban', `Ban ${u.name}? They will be logged out and can't log in.`)}
                            >
                              Ban
                            </button>
                          ))}
                        <button type="button" onClick={() => act(u, 'logout-all', `Log ${u.name} out of all devices?`)}>
                          Logout all
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            act(u, 'reset-password', `Reset ${u.name}'s password? You'll get a temporary one.`)
                          }
                        >
                          Reset password
                        </button>
                        {!self && (
                          <button
                            type="button"
                            onClick={() =>
                              act(
                                u,
                                'role',
                                u.role === 'admin' ? `Remove admin from ${u.name}?` : `Make ${u.name} an admin?`,
                                'PATCH',
                                { role: u.role === 'admin' ? 'user' : 'admin' },
                              )
                            }
                          >
                            {u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
