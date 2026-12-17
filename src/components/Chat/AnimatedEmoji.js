import { useState } from 'react';
import { codeToEmoji, notoAnimated, notoCode, notoStatic } from '../../utils/media';

// Halto-chalto emoji: 😊 smile kare, 😂 hase, ❤️ dhabke...
// Google na "Noto Animated Emoji" (CC BY 4.0) mathi.
//   emoji  = "😊" (athva code = "1f60a")
//   still  = true hoy to sthir (nanu svg) batavo, mouse lavo/active=true tyare j halto (picker mate halku)
// Je emoji nu animation nathi (jem ke 🇮🇳 flag) tyare saadu emoji j batavo.
function EmojiImage({ emoji, code: codeProp, still = false, active = false, className = '' }) {
  // 0 = fe0f sathe try, 1 = fe0f vagar try, 2 = Noto ma nathi -> saadu emoji
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState(false);
  const code = codeProp || notoCode(emoji, attempt === 0);
  const noFe0fVersion = codeProp || code === notoCode(emoji, false);
  const playing = !still || hover || active;
  const text = emoji || codeToEmoji(codeProp);

  if (attempt >= 2) return <span className={`anim-emoji plain ${className}`}>{text}</span>;
  return (
    <img
      className={`anim-emoji ${className}`}
      src={playing ? notoAnimated(code) : notoStatic(code)}
      alt={text}
      draggable="false"
      loading="lazy"
      onMouseEnter={still ? () => setHover(true) : undefined}
      onMouseLeave={still ? () => setHover(false) : undefined}
      onError={() => setAttempt((a) => (a === 0 && !noFe0fVersion ? 1 : 2))}
    />
  );
}

// key: emoji badlay (message edit thay) to navi sharuaat, nahi to juna emoji nu "animation nathi" yaad rahi jay
const AnimatedEmoji = (props) => <EmojiImage key={props.code || props.emoji} {...props} />;

export default AnimatedEmoji;
