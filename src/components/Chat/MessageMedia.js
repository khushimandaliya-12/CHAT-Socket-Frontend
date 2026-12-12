import { useState } from 'react';
import { codeToEmoji, stickerSrc } from '../../utils/media';
import AnimatedEmoji from './AnimatedEmoji';

// Message ni andar GIF athva sticker.
//   gif     -> GIPHY no halto photo (paholai/unchai pehlethi khabar, etle chat kudke nahi)
//   sticker -> "noto:..." = taiyar halto sticker, "/uploads/..." = mari banaveli sticker
function MessageMedia({ media }) {
  const [failed, setFailed] = useState(false);

  if (media.kind === 'gif') {
    const ratio = media.w && media.h ? `${media.w} / ${media.h}` : undefined;
    return (
      <div className="msg-gif" style={{ aspectRatio: ratio }}>
        {failed ? (
          <span className="msg-media-failed">GIF not available</span>
        ) : (
          <img src={media.url} alt="GIF" loading="lazy" onError={() => setFailed(true)} />
        )}
        <span className="gif-badge">GIF</span>
      </div>
    );
  }

  // Sticker
  if (media.url?.startsWith('noto:')) {
    const code = media.url.slice(5);
    return (
      <div className="msg-sticker">
        <AnimatedEmoji code={code} emoji={codeToEmoji(code)} />
      </div>
    );
  }
  return (
    <div className="msg-sticker">
      {failed ? (
        <span className="msg-media-failed">Sticker not available</span>
      ) : (
        <img src={stickerSrc(media.url)} alt="Sticker" loading="lazy" onError={() => setFailed(true)} />
      )}
    </div>
  );
}

export default MessageMedia;
