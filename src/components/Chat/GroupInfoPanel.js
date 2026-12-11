// Group ni mahiti (jamni baju): naam, members ni list, ane "Group chhodo"
function GroupInfoPanel({ group, members, me, online, onClose, onLeave }) {
  const leave = () => {
    if (window.confirm(`"${group.name}" group chhodvo che?`)) onLeave();
  };

  return (
    <aside className="media-panel">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Bandh karo">✕</button>
        <b>Group info</b>
      </div>

      <div className="group-info-top">
        <span className="avatar group lg">{group.name[0]?.toUpperCase()}</span>
        <b>{group.name}</b>
        <small>{members.length} members</small>
      </div>

      <div className="media-body">
        <h4 className="panel-title">Members</h4>
        {members.map((m) => (
          <div key={m.id} className="member-row">
            <span className="avatar sm">
              {m.name[0].toUpperCase()}
              {online.has(m.id) && <span className="online-dot" />}
            </span>
            <span className="member-name">{m.id === me.id ? 'Tame (You)' : m.name}</span>
            {m.role === 'admin' && <span className="role-badge">Admin</span>}
          </div>
        ))}
      </div>

      <button type="button" className="leave-btn" onClick={leave}>
        Group chhodo
      </button>
    </aside>
  );
}

export default GroupInfoPanel;
