import { fileUrl } from './file';

// ---------- Noto (Google) emoji: halto-chalto (webp) ane sthir (svg) photo ----------
const NOTO = 'https://fonts.gstatic.com/s/e/notoemoji/latest';

// "❤️" -> "2764_fe0f", "👍🏽" -> "1f44d_1f3fd"
export const notoCode = (emoji, keepFe0f = true) =>
  [...emoji]
    .map((ch) => ch.codePointAt(0).toString(16))
    .filter((cp) => keepFe0f || cp !== 'fe0f')
    .join('_');

export const notoAnimated = (code) => `${NOTO}/${code}/512.webp`;
export const notoStatic = (code) => `${NOTO}/${code}/emoji.svg`;

// "2764_fe0f" -> "❤️" (sticker no code pachho emoji ma, jem ke alt text mate)
export const codeToEmoji = (code) => String.fromCodePoint(...code.split('_').map((h) => parseInt(h, 16)));

// ---------- GIF / Sticker message ----------
// message.media = { kind: 'gif' | 'sticker', url, w, h }
//   sticker url: "noto:1f602" (taiyar sticker) athva "/uploads/..." (mari banaveli sticker)
export const mediaKindOf = (m) => m?.media?.kind || m?.media_kind || null;

export const mediaLabel = (kind) => (kind === 'gif' ? '🎞️ GIF' : kind === 'sticker' ? '✨ Sticker' : '');

// Sticker no photo URL (animated)
export const stickerSrc = (url = '') =>
  url.startsWith('noto:') ? notoAnimated(url.slice(5)) : fileUrl(url);
