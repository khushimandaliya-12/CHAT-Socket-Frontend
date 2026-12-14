import Avatar from './Avatar';

// Private chat ma samne vala ni mahiti: photo, about, ane Mute / Archive / Block
function UserInfoPanel({ user, online, lastSeen, onClose, onToggleMute, onToggleArchive, onToggleBlock, onClearChat }) {
  const block = () => {
    if (
      user.blocked ||
      window.confirm(`Block ${user.name}? You won't be able to message each other.`)
    ) {
      onToggleBlock();
    }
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
        <b>{user.name}</b>
        <small>{online ? 'online' : lastSeen}</small>
      </div>

      <div className="media-body">
        <h4 className="panel-title">About</h4>
        <p className="about-text">{user.about || 'Nothing written yet'}</p>

        <div className="settings-list">
          <label className="setting-row">
            <span>🔕 Mute notifications</span>
            <input type="checkbox" checked={Boolean(user.muted)} onChange={onToggleMute} />
          </label>
          <label className="setting-row">
            <span>🗄️ Archive chat</span>
            <input type="checkbox" checked={Boolean(user.archived)} onChange={onToggleArchive} />
          </label>
          <button type="button" className="setting-row setting-action danger" onClick={onClearChat}>
            <span>🧹 Clear chat</span>
          </button>
        </div>
      </div>

      <button type="button" className="leave-btn" onClick={block}>
        {user.blocked ? `Unblock ${user.name}` : `Block ${user.name}`}
      </button>
    </aside>
  );
}

export default UserInfoPanel;
