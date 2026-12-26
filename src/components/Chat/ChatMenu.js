import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { timerLabel } from '../../utils/disappearing';

// Chat header na jamni baju "⋮" menu: khuli chat par thata badha kaam ek jagya e.
//   Private chat: Contact info ... Delete chat.   Group: Group info ... Exit group.
// Bahar click ke Esc thi bandh thay.
function ChatMenu({
  chat,
  isGroup,
  onInfo,
  onSearch,
  onMedia,
  onSelect,
  onToggleMute,
  onToggleArchive,
  onTheme,
  onSounds,
  onDisappearing,
  onToggleLock,
  onExport,
  onClearChat,
  onToggleBlock,
  onDeleteChat,
  onLeaveGroup,
}) {
  const [open, setOpen] = useState(false);
  useBackClose(open, () => setOpen(false));
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Menu bandh kari ne kaam karo
  const item = (label, action, className) => (
    <button
      type="button"
      role="menuitem"
      className={className}
      onClick={() => {
        setOpen(false);
        action();
      }}
    >
      {label}
    </button>
  );

  return (
    <span className="menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className={'media-btn icon chat-menu-btn' + (open ? ' on' : '')}
        onClick={() => setOpen((v) => !v)}
        title="Menu"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        ⋮
      </button>
      {open && (
        <span className="msg-menu side-menu chat-menu" role="menu">
          {item(isGroup ? '👥 Group info' : '👤 Contact info and name', onInfo)}
          {item('🔍 Search', onSearch)}
          {item('📁 Media, links and docs', onMedia)}
          {item('☑️ Select messages', onSelect)}
          {item(chat.muted ? '🔔 Unmute notifications' : '🔕 Mute notifications', onToggleMute)}
          {item(chat.archived ? '📤 Unarchive chat' : '🗄️ Archive chat', onToggleArchive)}
          {item(
            chat.disappear_seconds ? `⏳ Disappearing messages (${timerLabel(chat.disappear_seconds)})` : '⏳ Disappearing messages',
            onDisappearing,
          )}
          {item(chat.locked ? '🔓 Unlock chat' : '🔒 Lock chat', onToggleLock)}
          {item('🎨 Chat theme', onTheme)}
          {item('🎵 Custom sounds', onSounds)}
          {item('💾 Export chat', onExport)}
          <div className="msg-menu-sep" />
          {item('🧹 Clear chat', onClearChat, 'danger')}
          {isGroup
            ? item('🚪 Exit group', onLeaveGroup, 'danger')
            : item(chat.blocked ? `✅ Unblock ${chat.name}` : `⛔ Block ${chat.name}`, onToggleBlock, 'danger')}
          {!isGroup && !chat.locked && item('🗑️ Delete chat', onDeleteChat, 'danger')}
        </span>
      )}
    </span>
  );
}

export default ChatMenu;
