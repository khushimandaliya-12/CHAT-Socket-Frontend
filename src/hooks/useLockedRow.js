import { useRef, useState } from 'react';
import { apiFetch } from '../services/api';
import { isValidPin } from '../utils/chatLock';

// Sidebar ni "🔒 Locked chats" ni line chhupavvi / pachhi batavvi. Aa browser ma yaad rahe.
//   hide() -> chhupavo.  reveal(search nu lakhan) -> sacho PIN hoy to line pachhi dekhay ane true aape.
//   takeVerified() -> search ma hamna j PIN nakhyo hoy to true (ek j vaar), etle line kholta fari PIN na puchhvo
// reveal Enter par j bolavvu: PIN ma akshar pan hoy che, etle dar search tapasiye to
// server ni khota PIN ni maryada (15 minute ma 10) naam shodhva ma j puri thai jay.
export default function useLockedRow(userId) {
  const storageKey = `lockedRowHidden:${userId}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(storageKey) === '1');
  const verified = useRef(false);

  const hide = () => {
    verified.current = false;
    localStorage.setItem(storageKey, '1');
    setHidden(true);
  };

  const reveal = async (text) => {
    const pin = text.trim();
    if (!hidden || !isValidPin(pin)) return false;
    try {
      await apiFetch('/users/me/chat-lock/verify', { method: 'POST', body: { pin } });
    } catch (err) {
      if (err.status === 403) return false; // khoto PIN: kai na batavvu
      throw err;
    }
    localStorage.removeItem(storageKey);
    setHidden(false);
    verified.current = true;
    return true;
  };

  const takeVerified = () => {
    const was = verified.current;
    verified.current = false;
    return was;
  };

  return { hidden, hide, reveal, takeVerified };
}
