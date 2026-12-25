import { useSyncExternalStore } from 'react';

// App ne phone / PC ma install karvu (icon sathe, app ni jem khule).
// Chrome / Edge "beforeinstallprompt" aape che, ghanivar login screen par j, etle page khulta j (index.js) pakdi rakho.
// iPhone par browser evu kai nathi aaptu: Share > Add to Home Screen jate karvu pade.
let promptEvent = null;
const listeners = new Set();
const setPrompt = (event) => {
  promptEvent = event;
  listeners.forEach((fn) => fn());
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // browser ni potani patti nahi, aapnu button
  setPrompt(e);
});
window.addEventListener('appinstalled', () => setPrompt(null));

const isInstalled = () => Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone);
// iPad potane Mac kahe che, pan Mac ma touch nathi
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

async function install() {
  if (!promptEvent) {
    window.alert('To install: tap the Share button in your browser, then "Add to Home Screen".');
    return;
  }
  const event = promptEvent;
  setPrompt(null); // ek event ek j vaar chale
  await event.prompt();
}

// install function, athva null (install thayelu che ke aa browser ma nathi thatu -> button na batavo)
export function useInstall() {
  const event = useSyncExternalStore(subscribe, () => promptEvent);
  return !isInstalled() && (event || isApple()) ? install : null;
}
