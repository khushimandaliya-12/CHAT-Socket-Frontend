// 😊 Status: chalu hoy (emoji ke text hoy ane samay puro na thayo hoy) to { emoji, text }, nahi to null.
// Server pan puro thayelo status nathi mokalto; aa browser ma list taji na thai hoy tyare mate.
export function activeStatus(user) {
  if (!user || (!user.status_emoji && !user.status_text)) return null;
  if (user.status_until && new Date(user.status_until).getTime() <= Date.now()) return null;
  return { emoji: user.status_emoji || '', text: user.status_text || '' };
}

// "📚 Studying"
export const statusLabel = (status) => (status ? `${status.emoji} ${status.text}`.trim() : '');

// Status popup na taiyar vikalp
export const STATUS_PRESETS = [
  { emoji: '📚', text: 'Studying' },
  { emoji: '💼', text: 'At work' },
  { emoji: '🏏', text: 'Watching match' },
  { emoji: '🍽️', text: 'Eating' },
  { emoji: '🚗', text: 'Driving' },
  { emoji: '🏋️', text: 'At the gym' },
  { emoji: '🎮', text: 'Gaming' },
  { emoji: '😴', text: 'Sleeping' },
];

// Status ketli vaar rahe (minutes). 'tonight' = aaj raat 12 sudhi, null = jate na jaay
export const STATUS_DURATIONS = [
  { key: '30', label: '30 minutes', minutes: 30 },
  { key: '60', label: '1 hour', minutes: 60 },
  { key: '240', label: '4 hours', minutes: 240 },
  { key: 'tonight', label: 'Today', minutes: 'tonight' },
  { key: 'never', label: "Don't clear", minutes: null },
];

// 'tonight' -> atyare thi raat 12 sudhi na minutes
export function durationMinutes(minutes) {
  if (minutes !== 'tonight') return minutes;
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  return Math.max(1, Math.round((midnight - Date.now()) / 60000));
}
