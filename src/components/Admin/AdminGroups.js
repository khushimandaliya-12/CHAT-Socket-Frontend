import { useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';
import Avatar from '../Chat/Avatar';

const when = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');

// 👥 Groups: yaadi (members, kone banavyu, chhello message) ane delete
function AdminGroups() {
  const { data, error, loading, reload } = useAdminFetch('/admin/groups');
  const [actionError, setActionError] = useState('');

  const remove = async (g) => {
    if (!window.confirm(`Delete group "${g.name}"? All its ${g.message_count} messages will be deleted for everyone.`))
      return;
    const { error: err } = await adminAction(`/admin/groups/${g.id}`, 'DELETE');
    setActionError(err || '');
    reload();
  };

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Groups {data && <small>({data.length})</small>}</h2>
      </div>
      {(error || actionError) && <p className="form-error">{error || actionError}</p>}
      {loading && !data && <p className="hint">Loading...</p>}
      {data?.length === 0 && <p className="hint">No groups yet.</p>}
      {data?.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>Created by</th>
                <th className="num">Members</th>
                <th className="num">Messages</th>
                <th>Last message</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((g) => (
                <tr key={g.id}>
                  <td>
                    <div className="admin-user">
                      <Avatar name={g.name} url={g.avatar_url} size="sm" group />
                      <b>{g.name}</b>
                    </div>
                  </td>
                  <td>{g.created_by_name || '—'}</td>
                  <td className="num">{g.member_count}</td>
                  <td className="num">{g.message_count}</td>
                  <td>{when(g.last_message_at)}</td>
                  <td>
                    <div className="admin-actions">
                      <button type="button" className="danger" onClick={() => remove(g)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminGroups;
