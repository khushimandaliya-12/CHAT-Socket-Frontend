// Page refresh thay tyare chalu call yaad rakho, jethi page khulta j pachha jodaiye.
// sessionStorage = fakt aa tab. Fakt REFRESH par j vapray (navo tab / juno tab kholo to nahi).
const KEY = 'ongoingCall';
const MAX_AGE_MS = 20000; // server pan aatli j raah juve che (RETURN_WAIT_MS)

function readSaved() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    return saved && isReload && Date.now() - saved.savedAt < MAX_AGE_MS ? saved : null;
  } catch {
    return null;
  }
}

let saved = readSaved();

// kind: 'direct' | 'group'
export const saveCall = (kind, info) => sessionStorage.setItem(KEY, JSON.stringify({ kind, savedAt: Date.now(), info }));

// Mute / camera bandh hatu? Refresh pachhi pan em j rahevu joie. Camera haju khulyo na hoy to pehla nu j (before).
export const mediaFlags = (stream, before) =>
  stream
    ? {
        muted: stream.getAudioTracks()[0]?.enabled === false,
        cameraOff: stream.getVideoTracks()[0]?.enabled === false,
      }
    : { muted: Boolean(before?.muted), cameraOff: Boolean(before?.cameraOff) };

// Ek j vaar male
export function takeSavedCall(kind) {
  if (saved?.kind !== kind) return null;
  const { info } = saved;
  saved = null;
  return info;
}
