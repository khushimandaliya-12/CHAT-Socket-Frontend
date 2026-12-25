import { useCallback, useState } from 'react';

// Adhura lakhela message: { "u5": "kem ch...", "g7": "..." }. Dar user na alag, browser ma yaad rahe.
const storageKey = (userId) => `chatDrafts:${userId}`;

function readDrafts(userId) {
  try {
    const drafts = JSON.parse(localStorage.getItem(storageKey(userId)));
    return drafts && typeof drafts === 'object' ? drafts : {};
  } catch {
    return {};
  }
}

// Logout: aa computer par bija koi ne adhuru lakhan na dekhay
export const clearDrafts = (userId) => localStorage.removeItem(storageKey(userId));

// { drafts, setDraft(chatKey, text) }. Khali text = draft kadho.
export function useDrafts(userId) {
  const [drafts, setDrafts] = useState(() => readDrafts(userId));

  const setDraft = useCallback(
    (chatKey, text) => {
      const change = (old) => {
        const next = { ...old };
        if (text) next[chatKey] = text;
        else delete next[chatKey];
        return next;
      };
      setDrafts(change);
      try {
        // Storage mathi taju lo, jethi bija tab na draft na bhunsay
        localStorage.setItem(storageKey(userId), JSON.stringify(change(readDrafts(userId))));
      } catch {
        // storage bharai gayu / bandh: app khuli rahe tya sudhi to draft rahe j
      }
    },
    [userId],
  );

  return { drafts, setDraft };
}
