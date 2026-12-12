// Emoji helper: message ma fakt emoji j che? ane kaya kaya emoji che?

const EMOJI_ONLY_RE = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u{1F1E6}-\u{1F1FF}‍️\s])+$/u;

// Text ne emoji ma todo (👍🏽, 👨‍👩‍👧, 🇮🇳 jeva jodela emoji ek j gane)
export const splitEmojis = (text = '') => {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)]
      .map((s) => s.segment)
      .filter((s) => s.trim());
  }
  return text.match(/\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|️|‍\p{Extended_Pictographic})*|[\u{1F1E6}-\u{1F1FF}]{2}/gu) || [];
};

// Fakt 1-6 emoji (bijo koi text nahi) -> true
export const isEmojiOnly = (text) =>
  !!text && text.length <= 30 && EMOJI_ONLY_RE.test(text) && splitEmojis(text).length <= 6;
