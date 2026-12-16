import { useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { apiFetch, apiUpload } from '../../services/api';
import Avatar from './Avatar';
import MemberPickerModal from './MemberPickerModal';
import { timerLabel } from '../../utils/disappearing';

// Group ni mahiti (jamni baju): photo, naam, members, mute/archive, ane chhodo.
// Admin hoy to: photo / naam badlo, member umero / kadho, admin banavo.
function GroupInfoPanel({
  group,
  members,
  me,
  online,
  people, // /users ni yaadi: contact + group na sathi
  contacts, // useContacts()
  onClose,
  onLeave,
  onToggleMute,
  onToggleArchive,
  onClearChat,
  onDisappearing,
  onSounds,
  nameOf,
  onError,
}) {
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(group.name);
  const [adding, setAdding] = useState(false);
  useBackClose(adding, () => setAdding(false));
  const [memberMenu, setMemberMenu] = useState(null); // kaya member nu menu khulu che
  const fileRef = useRef(null);
  const isAdmin = members.find((m) => m.id === me.id)?.role === 'admin';

  const call = (fn) => fn().catch((err) => onError(err.message));

  const saveName = (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === group.name) return setEditingName(false);
    call(() => apiFetch(`/groups/${group.id}`, { method: 'PATCH', body: { name: name.trim() } })).then(() =>
      setEditingName(false),
    );
  };

  const pickPhoto = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) call(() => apiUpload(`/groups/${group.id}/avatar`, file));
  };

  const removeMember = (m) => {
    setMemberMenu(null);
    if (window.confirm(`Remove ${nameOf(m.id, m.name)} from the group?`)) {
      call(() => apiFetch(`/groups/${group.id}/members/${m.id}`, { method: 'DELETE' }));
    }
  };

  const setRole = (m, role) => {
    setMemberMenu(null);
    call(() => apiFetch(`/groups/${group.id}/members/${m.id}`, { method: 'PATCH', body: { role } }));
  };

  // Contact na hoy eva member ne ahi thi j chat request
  const REQUEST_LABELS = { none: 'Request', sent: 'Requested', received: 'Accept' };
  const needsRequest = (m) => people.some((u) => u.id === m.id && !u.contact);

  const notMembers = people.filter((u) => u.contact && !members.some((m) => m.id === u.id));

  return (
    <aside className="media-panel">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Close">
          ✕
        </button>
        <b>Group info</b>
      </div>

      <div className="media-body no-pad">
        <div className="group-info-top">
          <Avatar
            name={group.name}
            url={group.avatar_url}
            size="xl"
            group
            onClick={isAdmin ? () => fileRef.current.click() : undefined}
          />
          {isAdmin && (
            <>
              <input type="file" ref={fileRef} accept="image/*" onChange={pickPhoto} hidden />
              <div className="row-actions">
                <button type="button" className="link-btn" onClick={() => fileRef.current.click()}>
                  {group.avatar_url ? 'Change photo' : 'Add photo'}
                </button>
                {group.avatar_url && (
                  <button
                    type="button"
                    className="link-btn muted"
                    onClick={() => call(() => apiFetch(`/groups/${group.id}/avatar`, { method: 'DELETE' }))}
                  >
                    Remove
                  </button>
                )}
              </div>
            </>
          )}

          {editingName ? (
            <form className="rename-form" onSubmit={saveName}>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus />
              <button type="submit" className="btn-primary">
                Save
              </button>
            </form>
          ) : (
            <b className="group-name">
              {group.name}
              {isAdmin && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setName(group.name);
                    setEditingName(true);
                  }}
                  title="Edit name"
                >
                  ✏️
                </button>
              )}
            </b>
          )}
          <small>{members.length} members</small>
        </div>

        <div className="settings-list padded">
          <label className="setting-row">
            <span>🔕 Mute notifications</span>
            <input type="checkbox" checked={Boolean(group.muted)} onChange={onToggleMute} />
          </label>
          <label className="setting-row">
            <span>🗄️ Archive chat</span>
            <input type="checkbox" checked={Boolean(group.archived)} onChange={onToggleArchive} />
          </label>
          <button type="button" className="setting-row setting-action" onClick={onDisappearing}>
            <span>⏳ Disappearing messages</span>
            <small>{timerLabel(group.disappear_seconds)}</small>
          </button>
          <button type="button" className="setting-row setting-action" onClick={onSounds}>
            <span>🎵 Custom sounds</span>
          </button>
          <button type="button" className="setting-row setting-action danger" onClick={onClearChat}>
            <span>🧹 Clear chat</span>
          </button>
        </div>

        <div className="padded">
          <h4 className="panel-title">Members</h4>
          {isAdmin && (
            <button type="button" className="add-member-btn" onClick={() => setAdding(true)}>
              ＋ Add member
            </button>
          )}
          {members.map((m) => (
            <div key={m.id} className="member-row">
              <Avatar name={nameOf(m.id, m.name)} url={m.avatar_url} size="sm" online={online.has(m.id)} />
              <span className="member-name">
                {m.id === me.id ? 'You' : nameOf(m.id, m.name)} <small className="user-handle">@{m.username}</small>
              </span>
              {needsRequest(m) && (
                <button
                  type="button"
                  className="link-btn"
                  disabled={contacts.relationWith(m.id) === 'sent'}
                  onClick={() => call(() => contacts.connect(m.id))}
                  title="Chat request"
                >
                  {REQUEST_LABELS[contacts.relationWith(m.id)]}
                </button>
              )}
              {m.role === 'admin' && <span className="role-badge">Admin</span>}
              {isAdmin && m.id !== me.id && (
                <span className="member-menu-wrap">
                  <button
                    type="button"
                    className="member-more"
                    onClick={() => setMemberMenu(memberMenu === m.id ? null : m.id)}
                  >
                    ⋯
                  </button>
                  {memberMenu === m.id && (
                    <span className="msg-menu member-menu">
                      {m.role === 'admin' ? (
                        <button type="button" onClick={() => setRole(m, 'member')}>
                          Dismiss as admin
                        </button>
                      ) : (
                        <button type="button" onClick={() => setRole(m, 'admin')}>
                          Make group admin
                        </button>
                      )}
                      <button type="button" className="danger" onClick={() => removeMember(m)}>
                        Remove from group
                      </button>
                    </span>
                  )}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <button type="button" className="leave-btn" onClick={onLeave}>
        Exit group
      </button>

      {adding && (
        <MemberPickerModal
          title="Add members"
          actionLabel="Add"
          users={notMembers}
          onClose={() => setAdding(false)}
          onPick={async (ids) => {
            await apiFetch(`/groups/${group.id}/members`, { method: 'POST', body: { member_ids: ids } });
            setAdding(false);
          }}
        />
      )}
    </aside>
  );
}

export default GroupInfoPanel;
