// Service worker: page bandh hoy tyare pan browser aa file jagade che ane notification batave che.
// (React build no bhag nathi, e j rite /sw.js par jay che. Page / photo cache nathi karti.)

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// Safari no niyam: dar push par popup batavvo j pade, nahi to notification bandh kari de
const mustShow = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

// Page khulu (pan chhupu) hoy ne pote pasand karelu sound vagade to popup chup rahe. 0.5 second ma javab na aave = nahi.
// Android ma chup popup screen upar nathi aavtu, etle tya hamesha system sound sathe.
function pageHasSound(pages) {
  if (!pages.length || /Android/.test(navigator.userAgent)) return false;
  const ask = new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => resolve(e.data);
    pages[0].postMessage({ type: 'can-play-sound' }, [port2]);
  });
  return Promise.race([ask, new Promise((resolve) => setTimeout(resolve, 500, false))]);
}

// ---------- Popup nu chitra: mokalnar no gol photo, na hoy to naam no akshar ----------
const APP_ICON = '/icons/app-192.png';
const SIZE = 192;
const PHOTO_WAIT_MS = 4000;
// src/components/Chat/Avatar.js jeva j rang, jethi app ane popup ma sarkhu dekhay
const COLORS = ['#4f7cff', '#f97066', '#22b573', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];
const colorOf = (name) => COLORS[[...name].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 0) % COLORS.length];

async function loadPhoto(url) {
  if (!url) return null;
  const res = await fetch(url, { signal: AbortSignal.timeout(PHOTO_WAIT_MS) });
  return res.ok ? createImageBitmap(await res.blob()) : null;
}

const toDataUrl = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });

async function iconFor(person) {
  if (!person?.name || !self.OffscreenCanvas) return APP_ICON;
  try {
    const photo = await loadPhoto(person.photo).catch(() => null);
    const canvas = new OffscreenCanvas(SIZE, SIZE);
    const c = canvas.getContext('2d');
    c.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
    c.clip();
    if (photo) {
      const side = Math.min(photo.width, photo.height); // vachche no choras bhag
      c.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
    } else {
      c.fillStyle = colorOf(person.name);
      c.fillRect(0, 0, SIZE, SIZE);
      c.fillStyle = '#fff';
      c.font = `bold ${SIZE / 2}px sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText([...person.name][0].toUpperCase(), SIZE / 2, SIZE * 0.53);
    }
    return await toDataUrl(await canvas.convertToBlob());
  } catch {
    return APP_ICON;
  }
}

// Badha popup ahi thi j: server nu push ane page pote mokle e banne
async function popup({ title, person, ...options }) {
  await self.registration.showNotification(title, { badge: '/icons/badge-96.png', icon: await iconFor(person), ...options });
}
self.addEventListener('message', (event) => {
  if (event.data?.type === 'show-notification') event.waitUntil(popup(event.data.note));
});

const openPages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

// Server thi aavyu: { title, body, tag, chat, person, call } (backend/utils/push.js)
async function showPush(note) {
  const pages = await openPages();
  if (!mustShow && pages.some((p) => p.visibilityState === 'visible')) return; // app same j che, page pote batave che
  const appSound = note.call || /^(chat_|locked_)/.test(note.tag); // message ane aavto call: app pase potanu sound che
  const silent = appSound && (await pageHasSound(pages));
  await popup({
    title: note.title,
    person: note.person,
    silent,
    body: note.body,
    tag: note.tag, // ek j chat na ghana message hoy to ek j popup
    renotify: true,
    requireInteraction: Boolean(note.call),
    ...(!silent && { vibrate: note.call ? [400, 200, 400, 200, 400, 200, 400] : [200] }),
    data: { chat: note.chat },
  });
}
self.addEventListener('push', (event) => {
  if (event.data) event.waitUntil(showPush(event.data.json()));
});

// Popup par tap: app khuli hoy to aagal lavo, nahi to kholo. Banne ma sidhi e j chat.
async function openApp(data) {
  const [page] = await openPages();
  if (page) {
    page.postMessage({ type: 'notification-click', data });
    return page.focus();
  }
  const { chat } = data;
  return self.clients.openWindow(chat ? `/?chat=${chat.type}-${chat.id}` : '/');
}
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openApp(event.notification.data || {}));
});
