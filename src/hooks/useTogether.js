import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';

// ======================================================================
//  "Together" session (1-to-1): ek saathe dorvu ('draw'), YouTube jovu ('watch') ke ramvu ('game')
//
//  session = null athva { id, kind, peer: { id, name }, joined, peerAway, board | video | game, syncedAt }
//    joined   = samne valo aavi gayo (nahi to haju raah)
//    peerAway = samne vala nu net gayu / refresh kare che
//    syncedAt = server pase thi taju chitra kyare aavyu (board / video aa badlay tyare fari goThvay)
//  invite  = null athva { id, kind, from, name } - mane aamantran aavyu
//  Server baju: backend/socket/togetherHandlers.js
// ======================================================================
const SAVED_KEY = 'togetherSession'; // sessionStorage = fakt aa tab: refresh pachhi pacha jodava
const ACK_MS = 10000;

const END_TEXT = {
  left: (name) => `${name} closed the session`,
  declined: (name) => `${name} can't join right now`,
  no_answer: (name) => `${name} did not answer`,
  lost: (name) => `${name} lost connection`,
  moved: () => 'Opened in another tab',
};

export default function useTogether({ onNotice }) {
  const [session, setSession] = useState(null);
  const [invite, setInvite] = useState(null);
  const [connected, setConnected] = useState(socket.connected);
  const [starting, setStarting] = useState(false);
  const sessionRef = useRef(null); // socket event ma haal nu session
  const inviteRef = useRef(null);
  inviteRef.current = invite;

  const update = useCallback((next) => {
    sessionRef.current = next;
    setSession(next);
    if (next) sessionStorage.setItem(SAVED_KEY, next.id);
    else sessionStorage.removeItem(SAVED_KEY);
  }, []);

  // Server ne puchho -> { session } aave to kholo. Bhool no sandesh pachho aape.
  const request = useCallback(
    (event, data) =>
      new Promise((resolve) => {
        socket.timeout(ACK_MS).emit(event, data, (err, res) => {
          if (err) return resolve('Server did not respond. Please try again.');
          if (res.error) return resolve(res.error);
          update({ ...res.session, syncedAt: Date.now() });
          resolve(null);
        });
      }),
    [update],
  );

  const start = async (user, kind) => {
    if (sessionRef.current || starting) return;
    setStarting(true);
    const error = await request('together:invite', { to: user.id, kind });
    setStarting(false);
    if (error) onNotice(error);
  };

  const accept = async () => {
    const { id } = invite;
    setInvite(null);
    if (sessionRef.current) leave(); // haju javab ni raah vali mari screen
    const error = await request('together:join', { id });
    if (error) onNotice(error);
  };

  const decline = () => {
    socket.emit('together:leave', { id: invite.id });
    setInvite(null);
  };

  const leave = useCallback(() => {
    if (!sessionRef.current) return;
    socket.emit('together:leave', { id: sessionRef.current.id });
    update(null);
  }, [update]);

  // 🎮 Niyam server tapase, ane navu chitra 'together:game' thi pachhu aave
  const startGame = (type) => socket.emit('together:game-start', { type, round: session.game.round });
  const playMove = (move) => socket.emit('together:game-move', { move, round: session.game.round });

  // Server nu taju chitra fari lo (refresh, net pachhu aavyu, ke board bharai gayu)
  const resync = useCallback(async () => {
    const id = sessionRef.current?.id || sessionStorage.getItem(SAVED_KEY);
    if (!id || !socket.connected) return;
    const error = await request('together:resume', { id });
    if (!error) return;
    if (sessionRef.current) onNotice(error);
    update(null);
  }, [request, update, onNotice]);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      resync();
    };
    const onDisconnect = () => {
      setConnected(false);
      setInvite(null); // haju chalu hase to server fari mokalshe
    };
    const onInvited = (next) => setInvite(next);
    const onHandled = ({ id }) => setInvite((v) => (v?.id === id ? null : v));
    const onPeer = ({ joined, away }) => {
      if (sessionRef.current) update({ ...sessionRef.current, joined, peerAway: away });
    };
    const onGame = ({ id, game }) => {
      if (sessionRef.current?.id === id) update({ ...sessionRef.current, game });
    };
    const onEnded = ({ id, reason }) => {
      if (inviteRef.current?.id === id) {
        setInvite(null);
        if (reason === 'no_answer') onNotice(`You missed an invite from ${inviteRef.current.name}`);
      }
      if (sessionRef.current?.id !== id) return;
      onNotice(END_TEXT[reason](sessionRef.current.peer.name || 'The other person'));
      update(null);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('together:invited', onInvited);
    socket.on('together:handled', onHandled);
    socket.on('together:peer', onPeer);
    socket.on('together:game', onGame);
    socket.on('together:ended', onEnded);
    resync(); // page refresh thayu ne socket pehlethi jodayelu hoy
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('together:invited', onInvited);
      socket.off('together:handled', onHandled);
      socket.off('together:peer', onPeer);
      socket.off('together:game', onGame);
      socket.off('together:ended', onEnded);
    };
  }, [resync, update, onNotice]);

  useEffect(() => leave, [leave]); // chat screen j bandh (logout / admin panel)

  return { session, invite, connected, starting, start, accept, decline, leave, resync, startGame, playMove };
}
