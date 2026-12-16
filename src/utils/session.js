import { SESSION_KEY as KEY } from '../config';

// Login pachhi { user, token, savedAt } localStorage ma rahe: browser bandh kari ne fari kholo to pan login chalu,
// Logout na karo tya sudhi. (Badha tab ma ek j user. Biju account sathe joie to Incognito tab vaapro.)
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

export const getSession = () => JSON.parse(localStorage.getItem(KEY) || 'null');
export const saveSession = ({ user, token }) => localStorage.setItem(KEY, JSON.stringify({ user, token, savedAt: Date.now() }));
export const clearSession = () => localStorage.removeItem(KEY);

// Token divas ma ek vaar navo lo, jethi vaparta raho tya sudhi login puru na thay
export const needsRenewal = () => Date.now() - (getSession()?.savedAt || 0) > RENEW_AFTER_MS;

// Bija tab ma login / logout thayu -> aa tab ma pan e j
export function onSessionChange(fn) {
  const listener = (e) => (e.key === KEY || e.key === null) && fn(getSession());
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
