// Disappearing messages na timer (seconds). Backend na TIMER_OPTIONS sathe sarkha j rakhva.
export const TIMER_OPTIONS = [
  { seconds: 24 * 3600, label: '24 hours' },
  { seconds: 7 * 24 * 3600, label: '7 days' },
  { seconds: 90 * 24 * 3600, label: '90 days' },
  { seconds: 0, label: 'Off' },
];

// 604800 -> "7 days" (bandh hoy to "Off")
export const timerLabel = (seconds) => TIMER_OPTIONS.find((o) => o.seconds === seconds)?.label || 'Off';
