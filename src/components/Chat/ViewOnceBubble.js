// Message ma view once photo (photo dekhati nathi, fakt "① Photo" button):
//   receiver + haju nathi kholyo -> "Tap to view" (ek j vaar)
//   kholayo -> "Opened",  mokalnar -> "Photo" / "Opened"
function ViewOnceBubble({ message: m, mine, onOpen }) {
  const opened = Boolean(m.viewed_at);
  const canOpen = !mine && !opened;
  const label = opened ? 'Opened' : mine ? 'Photo' : 'Photo · Tap to view';

  return (
    <button
      type="button"
      className={'view-once' + (opened ? ' opened' : '')}
      onClick={canOpen ? () => onOpen(m) : undefined}
      disabled={!canOpen}
      title={canOpen ? 'Opens only once' : undefined}
    >
      <span className="view-once-icon">①</span>
      {label}
    </button>
  );
}

export default ViewOnceBubble;
