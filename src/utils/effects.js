// Message effect (backend na utils/effects.js jetla j naam)
export const EFFECTS = [
  { key: 'confetti', label: 'Confetti', icon: '🎊' },
  { key: 'hearts', label: 'Hearts', icon: '❤️' },
  { key: 'fireworks', label: 'Fireworks', icon: '🎆' },
  { key: 'snow', label: 'Snow', icon: '❄️' },
];

// Aa shabdo lakhya hoy ane effect pasand na karyu hoy to jate effect
const AUTO = [
  { re: /\b(happy\s*birthday|hbd|congrats|congratulations|badhai|abhinandan)\b/i, effect: 'confetti' },
  { re: /\b(love\s*you|miss\s*you)\b|❤️|😍|🥰/i, effect: 'hearts' },
  { re: /\b(happy\s*new\s*year|happy\s*diwali|diwali)\b/i, effect: 'fireworks' },
  { re: /\b(merry\s*christmas|christmas)\b|☃️|❄️/i, effect: 'snow' },
];
export const autoEffect = (text = '') => AUTO.find((a) => a.re.test(text))?.effect || null;

// Mobile/computer ma "ochhu animation" setting chalu hoy to effect nahi
export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
