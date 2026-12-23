import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SHOWN = 4;

// Call ni moti screen upar dekhata message (components/Chat/CallMessages.js).
//   item = { id, chat: { type, id }, title, name, photo, text, replyTo, locked?, mine? }   me = { name, photo } (mara message mate)
//   title dekhatu nathi (fakt DP + lakhan), screen reader mate che
//   Message potani mele jata nathi: chhella MAX_SHOWN rahe, navo aave to sauthi juno upar jay
//   leave(ids) = aa message kadho (delete / samay puro), clear() = ✕ thi badha chhupavo (navo aave to fari dekhay)
//   leaving = upar jata jata zankho thay che, pachhi yaadi mathi nikle
//   replyTo = javab kone jashe (group no message hoy to group nu naam, ek vyakti nahi)
//   show(item) -> dekhadyu to true; moti screen na hoy (nani bari / call nathi) to false, etle roj nu popup batavvu
const LEAVE_MS = 400; // App.css .call-msg.leaving jetlu j

export default function useCallMessages(me) {
  const [items, setItems] = useState([]);
  const [target, setTarget] = useState(null); // lakhvanu box khulu: kone ({ chat, replyTo }); message par tap karyu hoy to e item (id sathe)
  const onScreen = useRef(false);

  const show = useCallback((item) => {
    if (!onScreen.current || document.hidden) return false;
    setItems((old) => {
      // MAX_SHOWN thi vadhu thay to sauthi upar no (juno) jay
      const staying = old.filter((x) => !x.leaving);
      const extra = staying.slice(0, Math.max(0, staying.length + 1 - MAX_SHOWN));
      return [...old.map((x) => (extra.includes(x) ? { ...x, leaving: true } : x)), item];
    });
    return true;
  }, []);
  const leave = useCallback((ids) => setItems((old) => old.map((x) => (ids.includes(x.id) ? { ...x, leaving: true } : x))), []);
  const clear = useCallback(() => setItems((old) => old.map((x) => ({ ...x, leaving: true }))), []);

  // Zankho thai gayelo message kadho
  const anyLeaving = items.filter((x) => x.leaving).map((x) => x.id).join();
  useEffect(() => {
    if (!anyLeaving) return undefined;
    const gone = new Set(anyLeaving.split(','));
    const timer = setTimeout(() => setItems((old) => old.filter((x) => !gone.has(String(x.id)))), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [anyLeaving]);

  // Moti screen khuli / bandh
  const setOnScreen = useCallback((on) => {
    onScreen.current = on;
    if (on) return;
    setItems([]);
    setTarget(null);
  }, []);

  return { me, items, target, setTarget, show, leave, clear, setOnScreen };
}
