import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { MESSAGE_EDIT_MINUTES } from '../../config';
import { fileKind } from '../../utils/file';
import { isEmojiOnly, splitEmojis } from '../../utils/emoji';
import AnimatedEmoji from './AnimatedEmoji';
import MessageMedia from './MessageMedia';
import { mediaKindOf, mediaLabel } from '../../utils/media';
import MessageFile from './MessageFile';
import RichText from './RichText';
import PollCard from './PollCard';
import ChecklistCard from './ChecklistCard';
import EventCard from './EventCard';
import ViewOnceBubble from './ViewOnceBubble';
import {
  CopyIcon,
  EditIcon,
  EmojiIcon,
  ForwardIcon,
  InfoIcon,
  MoreIcon,
  PinIcon,
  ReplyIcon,
  SelectIcon,
  StarIcon,
  TrashIcon,
} from './Icons';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// Reply/quote ma file hoy to nanu lakhan
export function shortText(m) {
  if (!m) return '';
  if (m.deleted) return '🚫 This message was deleted';
  if (m.view_once) return '① Photo';
  if (m.text) return m.text;
  if (mediaKindOf(m)) return mediaLabel(mediaKindOf(m)); // GIF / sticker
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
  nameOf, // (userId, server nu naam) => me rakhelu naam, nahi to asal
  onOpenImage,
  onJumpTo, // reply quote par click -> asli message sudhi jao
  onReply,
  onReact,
  onEdit,
  onForward,
  onDelete,
  onCopy,
  onRetry, // ⚠ na mokalayelo message fari mokalo
  onDiscard, // ⚠ na mokalayelo message kadhi nakho
  onPin, // (message, pinned true/false)
  onStar,
  onInfo, // fakt mara message mate
  mentionNames, // group members na naam (@mention highlight)
  search, // chat search no shabd (pilo highlight)
  searchCurrent, // aa message search nu atyare nu result che?
  groupFirst = true, // ek j vyakti na lagatar message ma pehlo?
  groupLast = true, // ... chhello?
  selectMode = false, // ghana message pasand karvana chalu che? (checkbox dekhay, menu nahi)
  selected = false, // aa message pasand thayelo che?
  onSelect, // (message) => pasand karo / hatavo. Menu ma "Select" thi selection sharu thay
  onVote, // (message, optionIds) => poll ma maro vote
  onToggleChecklist, // (message, item, done) => checklist item tick / untick
  onAddChecklistItem, // (message, text) => checklist ma navu item
  onRemind, // (message) => "Remind me" popup
  onOpenViewOnce, // (message) => view once photo ek vaar kholo
  onReplayEffect, // (effect) => 🎉 effect fari chalavo
  onRsvp, // (message, 'going' | 'maybe' | 'no' | null) => plan ma maro javab
  onReport, // (message) => 🚩 admin ne fariyad (bija na message mate)
}) {
  const [menu, setMenu] = useState(null); // null | 'react' | 'more'
  const [openUp, setOpenUp] = useState(true); // menu upar khule ke niche (jagya pramane)
  const ref = useRef(null);
  const deleted = Boolean(m.deleted_at);
  // Fakt 1-6 emoji hoy (bijo text, file, reply nahi) to bubble vagar mota emoji batavo
  const emojiOnly =
    !deleted && !m.file_url && !m.media && !m.poll && !m.checklist && !m.event && !m.view_once && !m.reply_to && !m.forwarded && isEmojiOnly(m.text);
  // Fakt GIF / sticker (lakhan vagar): bubble vagar, saaf dekhay
  const mediaOnly = !deleted && !!m.media && !m.text;
  const emojiList = emojiOnly ? splitEmojis(m.text) : [];
  const groupCls = (groupFirst ? ' g-first' : '') + (groupLast ? ' g-last' : '');
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  // Potano, delete na thayelo message edit thay (MESSAGE_EDIT_MINUTES 0 hoy to game tyare)
  const canEdit =
    mine &&
    !deleted &&
    (!MESSAGE_EDIT_MINUTES || Date.now() - new Date(m.created_at).getTime() < MESSAGE_EDIT_MINUTES * 60 * 1000);

  useBackClose(menu, () => setMenu(null));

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

  // Selection ma: aakhi line par click = pasand / hatavo (bubble ni andar na button nahi chale)
  const selectable = !m.temp;
  const onRowClick = selectMode && selectable ? () => onSelect(m) : undefined;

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
    g.names.push(r.user_id === me.id ? 'You' : nameOf(r.user_id));
  }
  const myReaction = (m.reactions || []).find((r) => r.user_id === me.id)?.emoji;

  return (
    <div
      ref={ref}
      id={`msg-${m.id}`}
      className={`msg-row ${mine ? 'mine' : 'theirs'}${highlighted || searchCurrent ? ' highlight' : ''}${grouped.length ? ' has-reactions' : ''}${groupCls}${selectMode ? ' selecting' : ''}${selected ? ' selected' : ''}`}
      onClick={onRowClick}
      aria-selected={selectMode ? selected : undefined}
    >
      {selectMode && selectable && <span className={'select-check' + (selected ? ' on' : '')} aria-hidden="true" />}
      <div className={'bubble ' + (mine ? 'mine' : 'theirs') + (deleted ? ' deleted' : '') + (emojiOnly ? ' emoji-only' : '') + (mediaOnly ? ' media-only media-' + m.media.kind : '')}>
        {showName && (
          <div className="sender-name" style={{ color: nameColor }}>
            {nameOf(m.sender_id, m.sender_name)}
          </div>
        )}

        {deleted ? (
          <div className="msg-text deleted-text">
            🚫 {mine ? 'You deleted this message' : 'This message was deleted'}
          </div>
        ) : (
          <>
            {m.forwarded && <div className="forwarded-label">↪ Forwarded</div>}
            {m.auto_reply && <div className="forwarded-label">🤖 Auto-reply</div>}
            {m.reply_to && (
              <button type="button" className="reply-quote" onClick={() => onJumpTo(m.reply_to.id)}>
                <b>{m.reply_to.sender_id === me.id ? 'You' : nameOf(m.reply_to.sender_id, m.reply_to.sender_name)}</b>
                <span>{shortText(m.reply_to)}</span>
              </button>
            )}
            {m.media && <MessageMedia media={m.media} />}
            {m.view_once ? (
              <ViewOnceBubble message={m} mine={mine} onOpen={onOpenViewOnce} />
            ) : (
              <MessageFile message={m} onOpenImage={onOpenImage} />
            )}
            {m.event ? (
              <EventCard event={m.event} me={me} nameOf={nameOf} onRsvp={(status) => onRsvp(m, status)} />
            ) : m.checklist ? (
              <ChecklistCard
                checklist={m.checklist}
                me={me}
                nameOf={nameOf}
                onToggle={(item, done) => onToggleChecklist(m, item, done)}
                onAdd={(text) => onAddChecklistItem(m, text)}
              />
            ) : m.poll ? (
              // Group poll: "📊 prashn" text ni jagya e vote vadu card
              <PollCard poll={m.poll} me={me} nameOf={nameOf} onVote={(ids) => onVote(m, ids)} />
            ) : emojiOnly ? (
              // Fakt emoji: halta-chalta mota emoji (😊 smile kare, ❤️ dhabke)
              <div className={`msg-text emoji-anim n${Math.min(emojiList.length, 4)}`}>
                {emojiList.map((e, i) => (
                  <AnimatedEmoji key={i} emoji={e} />
                ))}
              </div>
            ) : (
              m.text && (
                <div className="msg-text">
                  <RichText text={m.text} names={mentionNames} meName={me.name} search={search} />
                </div>
              )
            )}
            {/* Link preview: server pachhi thi mokle (title, description, photo) */}
            {m.link_preview && (
              <a className="link-preview" href={m.link_preview.url} target="_blank" rel="noopener noreferrer">
                {m.link_preview.image && (
                  <img src={m.link_preview.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
                )}
                <span className="link-preview-body">
                  <b>{m.link_preview.title}</b>
                  {m.link_preview.description && <small>{m.link_preview.description}</small>}
                  <em>{m.link_preview.site}</em>
                </span>
              </a>
            )}
          </>
        )}

        <small className="msg-meta">
          {m.pinned_at && !deleted && (
            <span className="meta-icon" title="Pinned">
              <PinIcon />
            </span>
          )}
          {m.starred && !deleted && (
            <span className="meta-icon star" title="Starred">
              <StarIcon filled />
            </span>
          )}
          {m.edited_at && !deleted && <span className="edited-label">edited</span>}
          {m.effect && !deleted && (
            <button
              type="button"
              className="meta-icon effect-replay"
              title="Replay effect"
              onClick={(e) => {
                e.stopPropagation();
                onReplayEffect(m.effect);
              }}
            >
              ✨
            </button>
          )}
          {m.silent && !deleted && (
            <span className="meta-icon" title="Sent silently (no notification)">
              🤫
            </span>
          )}
          {m.remind_at && !deleted && (
            <span className="meta-icon" title={`Reminder: ${new Date(m.remind_at).toLocaleString()}`}>
              🔔
            </span>
          )}
          {m.expires_at && !deleted && (
            <span className="meta-icon" title={`Disappears on ${new Date(m.expires_at).toLocaleString()}`}>
              ⏳
            </span>
          )}
          {time}
          {mine && !deleted && !m.temp && ticks}
          {m.temp && m.status === 'pending' && (
            <span className="sending-icon" title="Sending...">
              🕓
            </span>
          )}
        </small>

        {m.temp && m.status === 'failed' && (
          <div className="send-failed">
            <span>⚠ Not sent{m.error ? ` (${m.error})` : ''}</span>
            <button type="button" onClick={() => onRetry(m)}>
              Retry
            </button>
            <button type="button" className="muted" onClick={() => onDiscard(m)}>
              Delete
            </button>
          </div>
        )}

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
                <AnimatedEmoji emoji={g.emoji} still className="chip-emoji" />
                {g.count > 1 && <span>{g.count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mouse lavo tyare dekhata buttons */}
      {!selectMode && !deleted && !m.temp && (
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
            aria-label="More"
            data-tip="More"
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
                  <AnimatedEmoji emoji={e} />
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
              {canEdit && !m.poll && !m.checklist && !m.event && (
                <button type="button" onClick={run(onEdit)}>
                  <EditIcon /> Edit
                </button>
              )}
              {!m.poll && !m.checklist && !m.event && !m.view_once && (
                <button type="button" onClick={run(onForward)}>
                  <ForwardIcon /> Forward
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenu(null);
                  onPin(m, !m.pinned_at);
                }}
              >
                <PinIcon /> {m.pinned_at ? 'Unpin' : 'Pin'}
              </button>
              <button type="button" onClick={run(onRemind)}>
                <span className="menu-emoji">🔔</span> {m.remind_at ? 'Edit reminder' : 'Remind me'}
              </button>
              <button type="button" onClick={run(onStar)}>
                <StarIcon filled={m.starred} /> {m.starred ? 'Unstar' : 'Star'}
              </button>
              {mine && (
                <button type="button" onClick={run(onInfo)}>
                  <InfoIcon /> Message info
                </button>
              )}
              <button type="button" onClick={run(onSelect)}>
                <SelectIcon /> Select
              </button>
              {!mine && (
                <button type="button" onClick={run(onReport)}>
                  <span className="menu-emoji">🚩</span> Report
                </button>
              )}
              <div className="msg-menu-sep" />
              <button type="button" className="danger" onClick={run(onDelete)}>
                <TrashIcon /> Delete
              </button>
            </div>
          )}
        </div>
      )}
      {/* "Mara mate delete" delete thayela message par pan thay */}
      {!selectMode && deleted && (
        <div className="msg-actions">
          <button type="button" aria-label="Delete for me" data-tip="Delete" onClick={run(onDelete)}>
            <TrashIcon />
          </button>
        </div>
      )}
    </div>
  );
}

export default MessageItem;
