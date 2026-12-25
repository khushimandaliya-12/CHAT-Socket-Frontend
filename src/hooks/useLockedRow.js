import { useState } from 'react';
import { apiFetch } from '../services/api';
import { isValidPin } from '../utils/chatLock';

// Sidebar ni "🔒 Locked chats" ni line chhupavvi / batavvi.
//   hidden   = user e chhupavi che. Aa browser ma yaad rahe, fakt unhide() thi j badlay.
//   revealed = chhupi che, pan search ma sacho PIN nakhyo etle thodi vaar dekhay che (conceal() ke refresh sudhi)
//   visible  = line atyare dekhadvi?
//   reveal(search nu lakhan) -> sacho PIN hoy to true. Enter par j bolavvu: PIN ma akshar pan hoy che, etle dar
//   search tapasiye to server ni khota PIN ni maryada (15 minute ma 10) naam shodhva ma j puri thai jay.
export default function useLockedRow(userId) {
  const storageKey = `lockedRowHidden:${userId}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(storageKey) === '1');
  const [revealed, setRevealed] = useState(false);

  const hide = () => {
    localStorage.setItem(storageKey, '1');
    setHidden(true);
    setRevealed(false);
  };
  const unhide = () => {
    localStorage.removeItem(storageKey);
    setHidden(false);
    setRevealed(false);
  };
  const conceal = () => setRevealed(false);

  const reveal = async (text) => {
    const pin = text.trim();
    if (!hidden || !isValidPin(pin)) return false;
    try {
      await apiFetch('/users/me/chat-lock/verify', { method: 'POST', body: { pin } });
    } catch (err) {
      if (err.status === 403) return false; // khoto PIN: kai na batavvu
      throw err;
    }
    setRevealed(true);
    return true;
  };

  return { hidden, revealed, visible: !hidden || revealed, hide, unhide, reveal, conceal };
}
