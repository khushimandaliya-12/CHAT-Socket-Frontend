import { useEffect, useRef, useState } from 'react';
import { MAX_FILES } from '../../config';
import { formatDuration } from '../../utils/file';
import EmojiPicker from './EmojiPicker';
import { EFFECTS } from '../../utils/effects';
import { AttachIcon, EmojiIcon, ImageIcon, MicIcon, SendIcon, TrashIcon } from './Icons';

// Niche no message box: [ Message lakho...   😊 📎 🖼️ 🎤 | ➤ ]
// Voice record chalu hoy tyare: [ 🗑️  ● Recording 0:05            ➤ ]
function Composer({
  text,
  onTextChange, // (navo text) => void
  onPaste,
  onSubmit,
  onPickFiles, // (FileList) => void
  hasFiles, // pending file che? (to text vagar pan mokli shakay)
  uploading,
  voice, // useVoiceRecorder() nu result
  onSendVoice,
  banner, // box ni upar patti (reply / edit), na hoy to null
  editing, // message edit thay che? (to file/mic buttons nahi)
  onEscape, // Esc dabave tyare (reply/edit radd)
  mentionUsers, // group ma: [{ id, name }] -> "@" lakho etle list
  disabled, // block hoy tyare (lakhi na shakay)
  onSendMedia, // GIF / sticker pasand karyu: ({ kind, url, w, h }) => void
  onSchedule, // ⏰ lakhelo text pachhi mokalo (popup khole)
  onCreatePoll, // 📊 group poll (fakt group ma aapvanu, nahi to button nahi)
  onCreateChecklist, // ✅ group checklist (fakt group ma)
  onCreateEvent, // 📅 group plan (fakt group ma)
  onDoodle, // ✏️ chitra dori ne mokalo
  silent, // 🤫 chalu: have pachhi na message notification vagar
  onToggleSilent,
  effect, // ✨ have pachhi na message sathe aakhi screen animation (null = nahi)
  onEffectChange, // (key | null) => void
}) {
  const [showEmoji, setShowEmoji] = useState(false);
  const [showEffects, setShowEffects] = useState(false);
  const effectRef = useRef(null);
  // Effect menu: bahar click ke Esc thi bandh
  useEffect(() => {
    if (!showEffects) return undefined;
    const onDown = (e) => !effectRef.current?.contains(e.target) && setShowEffects(false);
    const onKey = (e) => e.key === 'Escape' && setShowEffects(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [showEffects]);
  const chosenEffect = EFFECTS.find((e) => e.key === effect);
  // @mention: cursor pehla "@lakhan" hoy to e lakhan (null = list bandh)
  const [mention, setMention] = useState(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const mentionList =
    mention !== null && mentionUsers?.length
      ? mentionUsers.filter((u) => u.name.toLowerCase().startsWith(mention.toLowerCase())).slice(0, 6)
      : [];

  // Text badlay tyare: cursor pehla "@..." che? to mention list kholo
  const changeText = (value, caret) => {
    onTextChange(value);
    if (!mentionUsers?.length) return;
    const match = value.slice(0, caret).match(/(^|\s)@([\p{L}\p{N}_]*)$/u);
    setMention(match ? match[2] : null);
    setMentionIndex(0);
  };

  // Pasand karelu naam "@naam " tarike muko
  const pickMention = (user) => {
    const input = inputRef.current;
    const caret = input?.selectionStart ?? text.length;
    const before = text.slice(0, caret).replace(/@([\p{L}\p{N}_]*)$/u, `@${user.name} `);
    const next = before + text.slice(caret);
    onTextChange(next);
    setMention(null);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(before.length, before.length);
    });
  };

  const onKeyDown = (e) => {
    if (mentionList.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        setMentionIndex((i) => (i + dir + mentionList.length) % mentionList.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pickMention(mentionList[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        setMention(null);
        return;
      }
    }
    if (e.key === 'Escape') onEscape?.();
  };
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const mediaRef = useRef(null);

  const canSend = (text.trim() || hasFiles || editing) && !uploading;

  // Reply/edit chalu thay tyare text box ma cursor muko
  useEffect(() => {
    if (banner) inputRef.current?.focus();
  }, [banner]);

  // Emoji cursor hoy tya j muko (chhelle nahi)
  const addEmoji = (emoji) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    onTextChange(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const pick = (e) => {
    onPickFiles(e.target.files);
    e.target.value = ''; // same file fari pasand kari shakay
  };

  if (voice.recording) {
    return (
      <div className="composer-wrap">
        <div className="composer recording">
          <button type="button" className="composer-icon danger" onClick={voice.cancel} title="Cancel">
            <TrashIcon />
          </button>
          <span className="rec-dot" />
          <span className="rec-time">Recording... {formatDuration(voice.seconds)}</span>
          <span className="composer-divider" />
          <button type="button" className="composer-send active" onClick={onSendVoice} title="Send">
            <SendIcon />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="composer-wrap" onSubmit={onSubmit}>
      {banner}
      {mentionList.length > 0 && (
        <div className="mention-list">
          {mentionList.map((u, i) => (
            <button
              key={u.id}
              type="button"
              className={i === mentionIndex ? 'on' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pickMention(u)}
            >
              <span className="avatar sm">{u.name[0].toUpperCase()}</span>
              {u.name}
            </button>
          ))}
        </div>
      )}
      {showEmoji && <EmojiPicker onPick={addEmoji} onSendMedia={onSendMedia} onClose={() => setShowEmoji(false)} />}

      {/* chhupa file input: 📎 = koi pan file, 🖼️ = fakt photo/video */}
      <input type="file" ref={fileRef} onChange={pick} multiple hidden />
      <input type="file" ref={mediaRef} onChange={pick} accept="image/*,video/*" multiple hidden />

      <div className="composer">
        <input
          ref={inputRef}
          className="composer-input"
          maxLength={5000} // backend ni MAX_TEXT jetlu j
          value={text}
          onChange={(e) => changeText(e.target.value, e.target.selectionStart)}
          onPaste={onPaste}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={
            editing
              ? 'Edit message...'
              : hasFiles
                ? 'Add a caption (optional)...'
                : silent
                  ? 'Silent message (no notification)...'
                  : 'Type a message'
          }
        />
        <button
          type="button"
          className={'composer-icon' + (showEmoji ? ' on' : '')}
          onMouseDown={(e) => e.preventDefault()} // input nu focus/cursor na jaay
          onClick={() => setShowEmoji((v) => !v)}
          title="Emoji"
        >
          <EmojiIcon />
        </button>
        {!editing && (
          <>
            <button
              type="button"
              className="composer-icon"
              onClick={() => fileRef.current.click()}
              disabled={uploading}
              title={`Attach files (up to ${MAX_FILES} at a time)`}
            >
              <AttachIcon />
            </button>
            <button
              type="button"
              className="composer-icon"
              onClick={() => mediaRef.current.click()}
              disabled={uploading}
              title="Photos & videos"
            >
              <ImageIcon />
            </button>
            <button
              type="button"
              className="composer-icon"
              onClick={voice.start}
              disabled={uploading}
              title="Voice message"
            >
              <MicIcon />
            </button>
            {onEffectChange && (
              // Menu button ni baju j khule (span relative)
              <span className="effect-wrap" ref={effectRef}>
                <button
                  type="button"
                  className={'composer-icon' + (effect ? ' on' : '')}
                  onClick={() => setShowEffects((v) => !v)}
                  aria-expanded={showEffects}
                  title={chosenEffect ? `Effect: ${chosenEffect.label} (click to change)` : 'Send with effect'}
                >
                  {chosenEffect ? chosenEffect.icon : '✨'}
                </button>
                {showEffects && (
                  <div className="effect-picker" role="menu">
                    <small>Send with effect</small>
                    {EFFECTS.map((e) => (
                      <button
                        key={e.key}
                        type="button"
                        role="menuitemradio"
                        aria-checked={effect === e.key}
                        className={effect === e.key ? 'on' : ''}
                        onClick={() => {
                          onEffectChange(effect === e.key ? null : e.key); // e j fari dabavo = bandh
                          setShowEffects(false);
                          inputRef.current?.focus();
                        }}
                      >
                        <span>{e.icon}</span>
                        {e.label}
                      </button>
                    ))}
                  </div>
                )}
              </span>
            )}
            {onToggleSilent && (
              <button
                type="button"
                className={'composer-icon' + (silent ? ' on' : '')}
                onClick={onToggleSilent}
                aria-pressed={Boolean(silent)}
                title={silent ? 'Silent mode on: messages go without notification' : 'Send silently (no notification)'}
              >
                🤫
              </button>
            )}
            {onDoodle && (
              <button
                type="button"
                className="composer-icon"
                onClick={onDoodle}
                disabled={uploading}
                title="Doodle (draw)"
              >
                ✏️
              </button>
            )}
            {onCreateEvent && (
              <button
                type="button"
                className="composer-icon"
                onClick={onCreateEvent}
                disabled={uploading}
                title="Plan / event"
              >
                📅
              </button>
            )}
            {onCreateChecklist && (
              <button
                type="button"
                className="composer-icon"
                onClick={onCreateChecklist}
                disabled={uploading}
                title="Checklist"
              >
                ✅
              </button>
            )}
            {onCreatePoll && (
              <button type="button" className="composer-icon" onClick={onCreatePoll} disabled={uploading} title="Poll">
                📊
              </button>
            )}
            {/* Pachhi mokalo: fakt lakhan (file vagar) hoy tyare */}
            {onSchedule && text.trim() && !hasFiles && (
              <button
                type="button"
                className="composer-icon"
                onClick={onSchedule}
                disabled={uploading}
                title="Schedule message (send later)"
              >
                ⏰
              </button>
            )}
          </>
        )}
        <span className="composer-divider" />
        <button
          type="submit"
          className={'composer-send' + (canSend ? ' active' : '')}
          disabled={!canSend}
          title="Send (Enter)"
        >
          {uploading ? <span className="spinner" /> : <SendIcon />}
        </button>
      </div>
    </form>
  );
}

export default Composer;
