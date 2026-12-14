import { useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { DELETE_UNDO_SECONDS } from '../config';

// "Badha mate delete" thayela message nu lakhan (server pan aa j field khali kare che)
const DELETED_FIELDS = {
  text: '',
  file_url: null,
  file_name: null,
  file_type: null,
  media: null,
  reactions: [],
  reply_to: null,
};

const byTime = (a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id;

/**
 * Message delete (ek ke ghana) + "Undo".
 * Screen par turant delete dekhay, pan server ne DELETE_UNDO_SECONDS pachhi j jaay.
 * Vachche Undo dabavo to message potani jagya e pacha aave ane server ne kai na jaay.
 *
 *   const { undo, deleteMessages, undoDelete, commitDelete } = useMessageDelete(setMessages);
 *   deleteMessages([m1, m2], forEveryone)
 *   undo = { count, forEveryone, secondsLeft } | null
 */
export default function useMessageDelete(setMessages) {
  const [undo, setUndo] = useState(null);
  const pendingRef = useRef(null); // { messages, forEveryone, timer, ticker }

  const stopTimers = (pending) => {
    clearTimeout(pending.timer);
    clearInterval(pending.ticker);
  };

  // Baki rahelu delete have j server ne mokalo
  const commitDelete = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    stopTimers(pending);
    socket.emit('delete_messages', {
      message_ids: pending.messages.map((m) => m.id),
      for_everyone: pending.forEveryone,
    });
    pendingRef.current = null;
    setUndo(null);
  };

  const deleteMessages = (messages, forEveryone) => {
    if (!messages.length) return;
    commitDelete(); // pehla nu koi baki hoy to e pehla puru karo

    const ids = new Set(messages.map((m) => m.id));
    if (forEveryone) {
      const deletedAt = new Date().toISOString();
      setMessages((old) => old.map((m) => (ids.has(m.id) ? { ...m, ...DELETED_FIELDS, deleted_at: deletedAt } : m)));
    } else {
      setMessages((old) => old.filter((m) => !ids.has(m.id)));
    }

    const pending = { messages, forEveryone };
    pending.timer = setTimeout(commitDelete, DELETE_UNDO_SECONDS * 1000);
    pending.ticker = setInterval(
      () => setUndo((u) => (u ? { ...u, secondsLeft: Math.max(u.secondsLeft - 1, 0) } : u)),
      1000
    );
    pendingRef.current = pending;
    setUndo({ count: messages.length, forEveryone, secondsLeft: DELETE_UNDO_SECONDS });
  };

  // Undo: asli message pacha muko (samay pramane sachi jagya e)
  const undoDelete = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    stopTimers(pending);
    const originals = new Map(pending.messages.map((m) => [m.id, m]));
    setMessages((old) => {
      const restored = old.map((m) => originals.get(m.id) || m);
      const missing = pending.messages.filter((m) => !old.some((x) => x.id === m.id));
      return missing.length ? [...restored, ...missing].sort(byTime) : restored;
    });
    pendingRef.current = null;
    setUndo(null);
  };

  // Tab bandh / logout thay to pan baki rahelu delete mokli do
  useEffect(() => {
    window.addEventListener('beforeunload', commitDelete);
    return () => {
      window.removeEventListener('beforeunload', commitDelete);
      commitDelete();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { undo, deleteMessages, undoDelete, commitDelete };
}
