import { useRef, useState } from 'react';
import { MAX_FILES } from '../../config';
import { formatDuration } from '../../utils/file';
import EmojiPicker from './EmojiPicker';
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
}) {
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const mediaRef = useRef(null);

  const canSend = (text.trim() || hasFiles) && !uploading;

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
          <button type="button" className="composer-icon danger" onClick={voice.cancel} title="Radd karo">
            <TrashIcon />
          </button>
          <span className="rec-dot" />
          <span className="rec-time">Recording... {formatDuration(voice.seconds)}</span>
          <span className="composer-divider" />
          <button type="button" className="composer-send active" onClick={onSendVoice} title="Mokalo">
            <SendIcon />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="composer-wrap" onSubmit={onSubmit}>
      {showEmoji && <EmojiPicker onPick={addEmoji} onClose={() => setShowEmoji(false)} />}

      {/* chhupa file input: 📎 = koi pan file, 🖼️ = fakt photo/video */}
      <input type="file" ref={fileRef} onChange={pick} multiple hidden />
      <input type="file" ref={mediaRef} onChange={pick} accept="image/*,video/*" multiple hidden />

      <div className="composer">
        <input
          ref={inputRef}
          className="composer-input"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onPaste={onPaste}
          placeholder={hasFiles ? 'Caption lakho (optional)...' : 'Message lakho...'}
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
        <button
          type="button"
          className="composer-icon"
          onClick={() => fileRef.current.click()}
          disabled={uploading}
          title={`File mokalo (ek vaar ma ${MAX_FILES} sudhi)`}
        >
          <AttachIcon />
        </button>
        <button
          type="button"
          className="composer-icon"
          onClick={() => mediaRef.current.click()}
          disabled={uploading}
          title="Photo / video mokalo"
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
        <span className="composer-divider" />
        <button
          type="submit"
          className={'composer-send' + (canSend ? ' active' : '')}
          disabled={!canSend}
          title="Mokalo (Enter)"
        >
          {uploading ? <span className="spinner" /> : <SendIcon />}
        </button>
      </div>
    </form>
  );
}

export default Composer;
