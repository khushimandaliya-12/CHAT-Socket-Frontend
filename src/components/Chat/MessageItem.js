import { useEffect, useRef, useState } from 'react';
import { MESSAGE_EDIT_MINUTES } from '../../config';
import { fileKind } from '../../utils/file';
import MessageFile from './MessageFile';
import { CopyIcon, EditIcon, EmojiIcon, ForwardIcon, MoreIcon, ReplyIcon, TrashIcon } from './Icons';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// Reply/quote ma file hoy to nanu lakhan
export function shortText(m) {
  if (!m) return '';
  if (m.deleted) return '🚫 Message delete thayo';
  if (m.text) return m.text;
  const kind = fileKind(m.file_type);
  if (kind === 'image') return '📷 Photo';
  if (kind === 'video') return '🎥 Video';
  if (kind === 'audio') return m.file_name?.startsWith('voice-') ? '🎤 Voice message' : '🎵 Audio';
  return m.file_name ? `📄 ${m.file_name}` : '';
}

// Ek message nu bubble: upar naam (group), "Forwarded", reply quote, file, text, samay + tick,
// niche reactions. Mouse lavo to baju ma 😊 ↩ ⋯ (react / reply / vadhu) dekhay.
function MessageItem({
  message: m,
  mine,
  me,
  showName,
  nameColor,
  ticks,
  highlighted,
  nameOf, // (userId) => naam
  onOpenImage,
  onJumpTo, // reply quote par click -> asli message sudhi jao
  onReply,
  onReact,
  onEdit,
  onForward,
  onDelete,
  onCopy,
}) {
  const [menu, setMenu] = useState(null); // null | 'react' | 'more'
  const [openUp, setOpenUp] = useState(true); // menu upar khule ke niche (jagya pramane)
  const ref = useRef(null);
  const deleted = Boolean(m.deleted_at);
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  // Potano, delete na thayelo message edit thay (MESSAGE_EDIT_MINUTES 0 hoy to game tyare)
  const canEdit =
    mine &&
    !deleted &&
    (!MESSAGE_EDIT_MINUTES || Date.now() - new Date(m.created_at).getTime() < MESSAGE_EDIT_MINUTES * 60 * 1000);

  // Bahar click thay to menu bandh
  useEffect(() => {
    if (!menu) return;
    const close = (e) => !ref.current?.contains(e.target) && setMenu(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  // Menu kholo: upar 260px jagya hoy to upar, nahi to niche (pehla message mate)
  const toggleMenu = (name) => {
    if (menu === name) return setMenu(null);
    setOpenUp((ref.current?.getBoundingClientRect().top ?? 999) > 260);
    setMenu(name);
  };

  const run = (fn) => () => {
    setMenu(null);
    fn(m);
  };

  // Reactions ne emoji pramane bhega karo: [{ emoji, count, mine, names }]
  const grouped = [];
  for (const r of m.reactions || []) {
    let g = grouped.find((x) => x.emoji === r.emoji);
    if (!g) grouped.push((g = { emoji: r.emoji, count: 0, mine: false, names: [] }));
    g.count += 1;
    g.mine ||= r.user_id === me.id;
    g.names.push(r.user_id === me.id ? 'Tame' : nameOf(r.user_id));
  }
  const myReaction = (m.reactions || []).find((r) => r.user_id === me.id)?.emoji;

  return (
    <div
      ref={ref}
      id={`msg-${m.id}`}
      className={`msg-row ${mine ? 'mine' : 'theirs'}${highlighted ? ' highlight' : ''}${grouped.length ? ' has-reactions' : ''}`}
    >
      <div className={'bubble ' + (mine ? 'mine' : 'theirs') + (deleted ? ' deleted' : '')}>
        {showName && (
          <div className="sender-name" style={{ color: nameColor }}>
            {m.sender_name || nameOf(m.sender_id)}
          </div>
        )}

        {deleted ? (
          <div className="msg-text deleted-text">🚫 {mine ? 'Tame aa message delete karyo' : 'Aa message delete thayo'}</div>
        ) : (
          <>
            {m.forwarded && <div className="forwarded-label">↪ Forwarded</div>}
            {m.reply_to && (
              <button type="button" className="reply-quote" onClick={() => onJumpTo(m.reply_to.id)}>
                <b>{m.reply_to.sender_id === me.id ? 'Tame' : m.reply_to.sender_name}</b>
                <span>{shortText(m.reply_to)}</span>
              </button>
            )}
            <MessageFile message={m} onOpenImage={onOpenImage} />
            {m.text && <div className="msg-text">{m.text}</div>}
          </>
        )}

        <small className="msg-meta">
          {m.edited_at && !deleted && <span className="edited-label">edited</span>}
          {time}
          {mine && !deleted && ticks}
        </small>

        {grouped.length > 0 && (
          <div className="reactions">
            {grouped.map((g) => (
              <button
                key={g.emoji}
                type="button"
                className={'reaction-chip' + (g.mine ? ' mine' : '')}
                title={g.names.join(', ')}
                onClick={() => onReact(m, g.emoji)}
              >
                {g.emoji}
                {g.count > 1 && <span>{g.count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mouse lavo tyare dekhata buttons */}
      {!deleted && (
        <div className={'msg-actions' + (menu ? ' open' : '') + (openUp ? ' up' : '')}>
          <button
            type="button"
            aria-label="React"
            data-tip="React"
            className={menu === 'react' ? 'on' : ''}
            onClick={() => toggleMenu('react')}
          >
            <EmojiIcon />
          </button>
          <button type="button" aria-label="Reply" data-tip="Reply" onClick={run(onReply)}>
            <ReplyIcon />
          </button>
          <button
            type="button"
            aria-label="Vadhu"
            data-tip="Vadhu"
            className={menu === 'more' ? 'on' : ''}
            onClick={() => toggleMenu('more')}
          >
            <MoreIcon />
          </button>

          {menu === 'react' && (
            <div className="react-picker">
              {QUICK_REACTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  className={myReaction === e ? 'on' : ''}
                  onClick={() => {
                    setMenu(null);
                    onReact(m, e);
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {menu === 'more' && (
            <div className="msg-menu">
              <button type="button" onClick={run(onReply)}>
                <ReplyIcon /> Reply
              </button>
              {m.text && (
                <button type="button" onClick={run(onCopy)}>
                  <CopyIcon /> Copy
                </button>
              )}
              {canEdit && (
                <button type="button" onClick={run(onEdit)}>
                  <EditIcon /> Edit
                </button>
              )}
              <button type="button" onClick={run(onForward)}>
                <ForwardIcon /> Forward
              </button>
              <div className="msg-menu-sep" />
              <button type="button" className="danger" onClick={run(onDelete)}>
                <TrashIcon /> Delete
              </button>
            </div>
          )}
        </div>
      )}
      {/* "Mara mate delete" delete thayela message par pan thay */}
      {deleted && (
        <div className="msg-actions">
          <button type="button" aria-label="Mara mate hatavo" data-tip="Hatavo" onClick={run(onDelete)}>
            <TrashIcon />
          </button>
        </div>
      )}
    </div>
  );
}

export default MessageItem;
