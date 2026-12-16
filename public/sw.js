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

// Popup na button (Chrome: Android, Windows). Reply ma popup ma j lakhay. Biju browser aa avgane che.
// Chrome vadhu ma vadhu 2 button batave che, etle "Mute" app ma j.
const CHAT_ACTIONS = [
  { action: 'reply', type: 'text', title: 'Reply', placeholder: 'Type a message' },
  { action: 'read', title: 'Mark as read' },
];

// Badha popup ahi thi j: server nu push ane page pote mokle e banne
async function popup({ title, person, canReply, ...options }) {
  await self.registration.showNotification(title, {
    actions: canReply ? CHAT_ACTIONS : [],
    badge: '/icons/badge-96.png',
    icon: await iconFor(person),
    ...options,
  });
}
self.addEventListener('message', (event) => {
  if (event.data?.type === 'show-notification') event.waitUntil(popup(event.data.note));
});

const openPages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

// Server thi aavyu: { title, body, tag, chat, page, person, call, reply } (backend/utils/push.js)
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
    canReply: Boolean(note.reply),
    data: { chat: note.chat, page: note.page, reply: note.reply },
  });
}
self.addEventListener('push', (event) => {
  if (event.data) event.waitUntil(showPush(event.data.json()));
});

// Popup par tap: app khuli hoy to aagal lavo, nahi to kholo. Banne ma sidhi e j chat (ke chat request ni yaadi).
async function openApp(data) {
  const [page] = await openPages();
  if (page) {
    page.postMessage({ type: 'notification-click', data });
    return page.focus();
  }
  const { chat, page: target } = data;
  if (chat) return self.clients.openWindow(`/?chat=${chat.type}-${chat.id}`);
  return self.clients.openWindow(target ? `/?open=${target}` : '/');
}

// Server ne kaho. ticket = server ni chitthi (backend/utils/pushTickets.js), login token ni jagya e.
const post = (path, body) =>
  fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Popup ma lakhelo javab mokalo
async function sendReply(notification, text) {
  const { title, data } = notification;
  let error = 'Check your internet connection';
  try {
    const res = await post('/push/reply', { ticket: data.reply, text });
    const result = await res.json();
    if (result.ok) return;
    error = result.error || error;
  } catch {
    // net nathi -> niche "not sent"
  }
  await popup({ title: `Reply to ${title} was not sent`, body: `${error}. "${text}"`, tag: notification.tag, canReply: true, data });
}

// App khuli hati ne page e pote popup batavyo hato (chitthi nathi) -> page j mokle
async function replyFromPage(data, text) {
  const [page] = await openPages();
  if (page) page.postMessage({ type: 'notification-reply', data: { chat: data.chat, text } });
  else await openApp(data);
}

// "Mark as read": app kholya vagar chat vanchelu. Net na hoy to kai nahi, app ma unread j rahe.
async function markRead({ chat, reply }) {
  if (reply) return post('/push/read', { ticket: reply }).catch(() => {});
  const [page] = await openPages(); // page e pote popup batavyo hato -> page j kare
  return page?.postMessage({ type: 'notification-read', data: { chat } });
}

self.addEventListener('notificationclick', (event) => {
  const { notification, action } = event;
  const data = notification.data || {};
  const text = action === 'reply' ? event.reply?.trim() : '';
  notification.close();
  if (action === 'read') event.waitUntil(markRead(data));
  else if (!text) event.waitUntil(openApp(data));
  else if (data.reply) event.waitUntil(sendReply(notification, text));
  else event.waitUntil(replyFromPage(data, text));
});
