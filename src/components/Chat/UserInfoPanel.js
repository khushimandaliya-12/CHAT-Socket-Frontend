import Avatar from './Avatar';

// Private chat ma samne vala ni mahiti: photo, about, ane Mute / Archive / Block
function UserInfoPanel({ user, online, lastSeen, onClose, onToggleMute, onToggleArchive, onToggleBlock }) {
  const block = () => {
    if (
      user.blocked ||
      window.confirm(`${user.name} ne block karvo che? Tame ekbija ne private message nahi mokli shako.`)
    ) {
      onToggleBlock();
    }
  };

  return (
    <aside className="media-panel">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Bandh karo">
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
        <p className="about-text">{user.about || 'Kai lakhyu nathi'}</p>

        <div className="settings-list">
          <label className="setting-row">
            <span>🔕 Notification mute</span>
            <input type="checkbox" checked={Boolean(user.muted)} onChange={onToggleMute} />
          </label>
          <label className="setting-row">
            <span>🗄️ Archive chat</span>
            <input type="checkbox" checked={Boolean(user.archived)} onChange={onToggleArchive} />
          </label>
        </div>
      </div>

      <button type="button" className="leave-btn" onClick={block}>
        {user.blocked ? `Unblock ${user.name}` : `Block ${user.name}`}
      </button>
    </aside>
  );
}

export default UserInfoPanel;
