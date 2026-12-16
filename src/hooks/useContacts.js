import { useCallback, useEffect, useState } from 'react';
import socket from '../services/socket';
import { apiFetch } from '../services/api';
import { closeNotifications, showNotification } from '../services/notifications';
import { fileUrl } from '../utils/file';

const requestTag = (id) => `request_${id}`; // backend/utils/push.js jevu j, etle ek j popup

// Chat request: baki request ni yaadi ane eni par na kaam. (Contact pote /users ni yaadi ma aave che.)
//   relationWith(id) = 'sent' | 'received' | 'none'
export default function useContacts() {
  const [requests, setRequests] = useState({ received: [], sent: [] });

  const load = useCallback(
    () =>
      apiFetch('/contacts/requests')
        .then(setRequests)
        .catch((err) => console.error(err)),
    [],
  );

  useEffect(() => {
    // Koi e mane request mokli, athva mari request sweekari
    const onRequest = ({ user, accepted }) =>
      showNotification({
        title: user.name,
        body: accepted ? '✅ Accepted your chat request' : '👋 Sent you a chat request',
        tag: requestTag(user.id),
        person: { name: user.name, photo: user.avatar_url ? fileUrl(user.avatar_url) : null },
        data: accepted ? { chat: { type: 'user', id: user.id } } : { page: 'requests' },
        alsoPushed: true,
      });
    load();
    socket.on('connect', load); // net pachhu aavyu: vachche aaveli request
    socket.on('contacts_changed', load);
    socket.on('contact_request', onRequest);
    return () => {
      socket.off('connect', load);
      socket.off('contacts_changed', load);
      socket.off('contact_request', onRequest);
    };
  }, [load]);

  // Request moklo; emni aaveli hoy to Accept
  const connect = async (id) => {
    const { relation } = await apiFetch(`/contacts/${id}`, { method: 'POST' });
    closeNotifications(requestTag(id));
    return relation;
  };
  // Aaveli ne na pado / mokleli pachhi khecho
  const removeRequest = async (id) => {
    await apiFetch(`/contacts/${id}`, { method: 'DELETE' });
    closeNotifications(requestTag(id));
  };
  const setBlocked = (id, blocked) => apiFetch(`/users/${id}/block`, { method: blocked ? 'POST' : 'DELETE' });

  const relationWith = (id) => {
    if (requests.sent.some((p) => p.id === id)) return 'sent';
    return requests.received.some((p) => p.id === id) ? 'received' : 'none';
  };

  return { requests, connect, removeRequest, setBlocked, relationWith };
}
