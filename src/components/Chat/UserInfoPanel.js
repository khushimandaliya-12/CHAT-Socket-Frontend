import { useState } from 'react';
import Avatar from './Avatar';
import { timerLabel } from '../../utils/disappearing';
import { activeStatus, statusLabel } from '../../utils/status';
import { formatBirthday } from '../../utils/birthday';

// Private chat ma samne vala ni mahiti: photo, about, ane Mute / Archive / Block
// (Block no confirm Chat.js na toggleBlock ma j che, etle ⋮ menu ane aa panel banne sarkha chale.)
function UserInfoPanel({
  user,
  online,
  lastSeen,
  onClose,
  onToggleMute,
  onToggleArchive,
  onToggleBlock,
  onDeleteChat,
  onClearChat,
  onDisappearing,
  onSounds,
  onRename, // (navu naam) => save; khali = asal naam pachhu
}) {
  const [draft, setDraft] = useState(null); // null = naam badlata nathi
  const saveName = (e) => {
    e.preventDefault();
    const name = draft.trim();
    if (name !== user.name) onRename(name === user.real_name ? '' : name);
    setDraft(null);
  };

  return (
    <aside className="media-panel">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Close">
          ✕
        </button>
        <b>Contact info</b>
      </div>

      <div className="group-info-top">
        <Avatar name={user.name} url={user.avatar_url} size="xl" />
        {draft === null ? (
          <b className="group-name">
            {user.name}
            <button type="button" className="link-btn" onClick={() => setDraft(user.name)} title="Edit name" aria-label="Edit name">
              ✏️
            </button>
          </b>
        ) : (
          <>
            <form className="rename-form" onSubmit={saveName}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={user.real_name} maxLength={100} autoFocus />
              <button type="submit" className="btn-primary">
                Save
              </button>
            </form>
            <small>Only you see this name. Leave it empty to use "{user.real_name}".</small>
          </>
        )}
        {user.nickname && draft === null && <small>~ {user.real_name}</small>}
        <small className="user-handle">@{user.username}</small>
        <small>{online ? 'online' : lastSeen}</small>
      </div>

      <div className="media-body">
        <h4 className="panel-title">About</h4>
        <p className="about-text">{user.about || 'Nothing written yet'}</p>
        {user.birthday_day && (
          <>
            <h4 className="panel-title">Birthday</h4>
            <p className="about-text">
              🎂 {formatBirthday(user.birthday_day)}
              {user.birthday_today && ' · Today! 🎉'}
            </p>
          </>
        )}
        {activeStatus(user) && (
          <>
            <h4 className="panel-title">Status</h4>
            <p className="about-text">{statusLabel(activeStatus(user))}</p>
          </>
        )}

        <div className="settings-list">
          <label className="setting-row">
            <span>🔕 Mute notifications</span>
            <input type="checkbox" checked={Boolean(user.muted)} onChange={onToggleMute} />
          </label>
          <label className="setting-row">
            <span>🗄️ Archive chat</span>
            <input type="checkbox" checked={Boolean(user.archived)} onChange={onToggleArchive} />
          </label>
          <button type="button" className="setting-row setting-action" onClick={onDisappearing}>
            <span>⏳ Disappearing messages</span>
            <small>{timerLabel(user.disappear_seconds)}</small>
          </button>
          <button type="button" className="setting-row setting-action" onClick={onSounds}>
            <span>🎵 Custom sounds</span>
          </button>
          <button type="button" className="setting-row setting-action danger" onClick={onClearChat}>
            <span>🧹 Clear chat</span>
          </button>
          {!user.locked && (
            <button type="button" className="setting-row setting-action danger" onClick={onDeleteChat}>
              <span>🗑️ Delete chat</span>
            </button>
          )}
        </div>
      </div>

      <button type="button" className="leave-btn" onClick={onToggleBlock}>
        {user.blocked ? `Unblock ${user.name}` : `Block ${user.name}`}
      </button>
    </aside>
  );
}

export default UserInfoPanel;
