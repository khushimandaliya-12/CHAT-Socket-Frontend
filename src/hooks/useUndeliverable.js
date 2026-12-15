import { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';

const CHECK_EVERY_MS = 4000;
const WATCH_MS = 2 * 60 * 1000;

export const UNDELIVERABLE_TEXT = "This email address doesn't exist or can't receive email. Please check the spelling.";

// Code mokalya pachhi server ne puchhya karo: email "Address not found" thai ne pacho aavyo?
// true = address khotu. 2 minute pachhi puchhvanu bandh. ticket null = kai nahi.
export default function useUndeliverable(ticket) {
  const [failedTicket, setFailedTicket] = useState(null);

  useEffect(() => {
    if (!ticket) return undefined;
    const startedAt = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - startedAt > WATCH_MS) return clearInterval(timer);
      try {
        const { undeliverable } = await apiFetch('/auth/email-status', { method: 'POST', body: { ticket } });
        if (!undeliverable) return undefined;
        setFailedTicket(ticket);
        return clearInterval(timer);
      } catch {
        return undefined; // fakt vadhara ni madad: na male to pan code nakhi shakay
      }
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [ticket]);

  return Boolean(ticket) && failedTicket === ticket;
}
