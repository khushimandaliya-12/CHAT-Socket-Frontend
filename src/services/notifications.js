import { apiFetch } from './api';
import { canPlay } from '../utils/tones';

// ======================================================================
//  Notification: page same hoy tyare page batave, chhupu / bandh hoy tyare server nu push (public/sw.js) batave.
//  Banne service worker marfate, karan ke Android Chrome ma "new Notification()" chaltu j nathi.
// ======================================================================
const supported = 'Notification' in window && 'serviceWorker' in navigator;
let pushActive = false; // server aa browser ne push mokali shake che?

const worker = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);

// 'default' (puchhyu nathi) | 'granted' | 'denied' | 'unsupported'
export const notificationPermission = () => (supported ? Notification.permission : 'unsupported');
export const askNotificationPermission = () => Notification.requestPermission(); // button click par j chale

// base64url -> bytes (browser ne server ni chavi aa rite joie)
const toBytes = (key) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const sameKey = (buffer, bytes) => buffer && new Uint8Array(buffer).every((b, i) => b === bytes[i]);

// Login pachhi: aa browser ne mara naam par push mate nondhavo
export async function enablePush() {
  if (notificationPermission() !== 'granted' || !('PushManager' in window)) return;
  try {
    const { key } = await apiFetch('/push/key');
    if (!key) return;
    const serverKey = toBytes(key);
    const { pushManager } = await worker();
    let sub = await pushManager.getSubscription();
    if (sub && !sameKey(sub.options.applicationServerKey, serverKey)) {
      await sub.unsubscribe(); // server ni chavi badlai gai
      sub = null;
    }
    if (!sub) sub = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });
    await apiFetch('/push/subscribe', { method: 'POST', body: sub.toJSON() });
    pushActive = true;
  } catch (err) {
    console.warn('Push notifications are not available:', err.message);
  }
}

// Logout: aa browser par have koi notification na aave. (Session bhunsta PEHLA bolavo)
export async function disablePush() {
  pushActive = false;
  if (!supported) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager?.getSubscription();
  if (!sub) return;
  const { endpoint } = sub;
  await Promise.allSettled([sub.unsubscribe(), apiFetch('/push/unsubscribe', { method: 'POST', body: { endpoint } })]);
}

// note = { title, body, tag, person: { name, photo }, canReply, data: { chat: { type, id }, messageId? } athva { page: 'requests' } }
//   alsoPushed = server pan aa j mokle che, etle page chhupu hoy to ahi na batavo (be vaar na aave)
//   hasSound = app pote sound vagade che -> system nu sound nahi (be vaar na vage)
export async function showNotification({ alsoPushed = false, hasSound = false, ...note }) {
  if (notificationPermission() !== 'granted') return;
  if (alsoPushed && pushActive && document.hidden) return;
  const reg = await worker();
  reg.active.postMessage({ type: 'show-notification', note: { ...note, silent: hasSound && canPlay() } }); // sw.js photo dori ne batave
}

// sw.js puchhe che: "app pote sound vagadi shake che?" Ha -> popup chup rahe
if (supported) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'can-play-sound') e.ports[0].postMessage(canPlay());
  });
}

// Chat kholi / call upadyo -> eni notification kadhi nakho
export async function closeNotifications(tag) {
  if (!supported) return;
  const reg = await navigator.serviceWorker.getRegistration();
  (await reg?.getNotifications({ tag }))?.forEach((n) => n.close());
}

// sw.js no sandesh: popup par tap -> onClick({ chat, messageId, page }), popup ma lakhelo javab -> onReply({ chat, text }),
// "Mark as read" -> onRead({ chat })
export function onNotificationAction({ onClick, onReply, onRead }) {
  if (!supported) return () => {};
  const listener = (e) => {
    if (e.data?.type === 'notification-click') onClick(e.data.data);
    if (e.data?.type === 'notification-reply') onReply(e.data.data);
    if (e.data?.type === 'notification-read') onRead(e.data.data);
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => navigator.serviceWorker.removeEventListener('message', listener);
}

// Popup par tap thi app navi khuli: link ma "?chat=user-5" ke "?open=requests". Ek vaar vaanchi ne link saaf karo.
//   -> { chat } | { page } | null
export function takeLink() {
  const params = new URLSearchParams(window.location.search);
  const chat = params.get('chat')?.match(/^(user|group)-(\d+)$/);
  const page = params.get('open');
  if (!chat && !page) return null;
  window.history.replaceState(window.history.state, '', window.location.pathname);
  return chat ? { chat: { type: chat[1], id: Number(chat[2]) } } : { page };
}
