// ======================================================================
//  Badha sound: koi audio file nahi, browser na WebAudio thi banavela.
//  notes = [kyare (sec), frequency, ketlu lambu (sec)]. every = ring ketli second e fari vage.
//  Naam backend/utils/sounds.js sathe sarkha rakho.
// ======================================================================
export const MESSAGE_TONES = [
  { key: 'ding', name: 'Ding', notes: [[0, 1046, 0.5]] },
  { key: 'pop', name: 'Pop', notes: [[0, 520, 0.08], [0.07, 780, 0.1]] },
  { key: 'drop', name: 'Drop', notes: [[0, 1300, 0.1], [0.09, 870, 0.12], [0.19, 580, 0.2]] },
  { key: 'chime', name: 'Chime', notes: [[0, 784, 0.3], [0.14, 988, 0.3], [0.28, 1318, 0.5]] },
  { key: 'bell', name: 'Bell', notes: [[0, 880, 0.9], [0, 1760, 0.6], [0, 2640, 0.35]] },
  { key: 'knock', name: 'Knock', wave: 'triangle', notes: [[0, 190, 0.09], [0.16, 190, 0.09]] },
  { key: 'sparkle', name: 'Sparkle', notes: [[0, 1568, 0.12], [0.08, 1976, 0.12], [0.16, 2349, 0.12], [0.24, 3136, 0.3]] },
  { key: 'bubble', name: 'Bubble', notes: [[0, 400, 0.07], [0.08, 600, 0.07], [0.16, 900, 0.1]] },
];

export const RING_TONES = [
  { key: 'classic', name: 'Classic', every: 2, notes: [[0, 880, 0.35], [0, 1320, 0.35], [0.45, 880, 0.35], [0.45, 1320, 0.35]] },
  { key: 'melody', name: 'Melody', every: 2.6, notes: [[0, 659, 0.25], [0.25, 784, 0.25], [0.5, 988, 0.25], [0.75, 784, 0.25], [1, 1175, 0.6]] },
  { key: 'digital', name: 'Digital', every: 1.8, wave: 'square', notes: [[0, 1200, 0.09], [0.14, 1200, 0.09], [0.28, 1200, 0.09], [0.6, 1500, 0.09], [0.74, 1500, 0.09]] },
  { key: 'marimba', name: 'Marimba', every: 2.2, wave: 'triangle', notes: [[0, 523, 0.3], [0.18, 659, 0.3], [0.36, 784, 0.3], [0.54, 1046, 0.4], [0.9, 784, 0.3], [1.08, 1046, 0.5]] },
  { key: 'bells', name: 'Bells', every: 3, notes: [[0, 1046, 1], [0, 2093, 0.6], [0.6, 784, 1], [0.6, 1568, 0.6], [1.2, 1318, 1.2]] },
  { key: 'soft', name: 'Soft', every: 3, notes: [[0, 440, 0.8], [0.4, 554, 0.8], [0.8, 659, 1]] },
  { key: 'retro', name: 'Retro', every: 2.4, wave: 'sawtooth', notes: [[0, 440, 0.1], [0.12, 587, 0.1], [0.24, 440, 0.1], [0.36, 587, 0.1], [0.48, 440, 0.1], [0.6, 587, 0.1]] },
];
// Hu call karu chhu tyare: dhimu "tuuu... tuuu..."
const DIALLING = { key: 'dialling', every: 3, volume: 0.06, notes: [[0, 440, 1.2], [0, 480, 1.2]] };

// Dar jagya na sound: field = server nu naam
export const SOUND_KINDS = [
  { field: 'message_sound', label: '💬 Message', tones: MESSAGE_TONES, fallback: 'ding' },
  { field: 'voice_sound', label: '📞 Voice call', tones: RING_TONES, fallback: 'classic' },
  { field: 'video_sound', label: '📹 Video call', tones: RING_TONES, fallback: 'melody' },
];
export const kindOf = (field) => SOUND_KINDS.find((k) => k.field === field);

// Chat nu alag sound -> na hoy to app nu -> na hoy to mool
export const chosenSound = (field, chat, app) => chat?.[field] || app?.[field] || kindOf(field).fallback;

let ctx = null;
// Browser no niyam: user page par ek vaar tap kare pachhi j awaaj chale
function wake() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch {
    ctx = null; // browser awaaj nathi aapto
  }
}
// Phone ma rajaa tap chhodya pachhi (click) j male che, etle pointerdown nahi
window.addEventListener('click', wake);
window.addEventListener('touchend', wake);
window.addEventListener('keydown', wake);
export const canPlay = () => ctx?.state === 'running';

const nothing = () => {};

const WAKE_LIMIT_MS = 500; // aatla ma awaaj chalu na thay to aa sound jata karo (pachhi achanak na vage)

// Ek vaar vagado. Pachhu male e function bolavo to vachche bandh thay.
function playOnce(tone) {
  wake();
  if (!ctx) return nothing;
  if (canPlay()) return schedule(tone);
  let stop = nothing;
  let cancelled = false;
  const asked = Date.now();
  ctx
    .resume()
    .then(() => {
      if (!cancelled && Date.now() - asked < WAKE_LIMIT_MS) stop = schedule(tone);
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    stop();
  };
}

function schedule({ notes, wave = 'sine', volume = 0.16 }) {
  const out = ctx.createGain();
  out.gain.value = wave === 'square' || wave === 'sawtooth' ? volume * 0.4 : volume; // aa be wave vadhare tikha hoy
  out.connect(ctx.destination);
  notes.forEach(([at, frequency, length]) => {
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const note = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = frequency;
    note.gain.setValueAtTime(0, start);
    note.gain.linearRampToValueAtTime(1, start + 0.01);
    note.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(note).connect(out);
    osc.start(start);
    osc.stop(start + length);
  });
  return () => out.disconnect();
}

// field = 'message_sound' | 'voice_sound' | 'video_sound', key = sound nu naam ('none' = chup)
export function playSound(field, key) {
  const tone = kindOf(field).tones.find((t) => t.key === key);
  return tone ? playOnce(tone) : nothing;
}

// ---------- Call ni ring ----------
let ringTimer = null;
let stopSound = nothing;

export function stopRing() {
  clearTimeout(ringTimer);
  stopSound();
  stopSound = nothing;
}

function loop(getTone) {
  stopRing();
  const next = () => {
    const tone = getTone();
    if (tone) stopSound = playOnce(tone);
    ringTimer = setTimeout(next, (tone?.every || 1) * 1000);
  };
  next();
}

// Aavto call. getKey dar vaare puchhay, jethi chats ni yaadi modi aave to pan sachu sound vage.
export const startRing = (getKey) =>
  loop(() => {
    const key = getKey();
    return RING_TONES.find((t) => t.key === key);
  });
export const startDialling = () => loop(() => DIALLING);
