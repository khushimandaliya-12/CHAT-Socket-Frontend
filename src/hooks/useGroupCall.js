import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { startRing, stopRing } from '../utils/ringtone';
import { getMedia, ICE_SERVERS } from './useCall';

// ======================================================================
//  GROUP voice / video call (mesh) - vadhu ma vadhu 6 loko
//
//  Mesh = dar vyakti bija DAR vyakti sathe sidho jodaay (1-to-1 jevu j, pan ghana connection).
//  Navo aavnar: server pase thi "andar kon che" yaadi male -> darek ne OFFER mokle.
//  Andar valo:  OFFER aave -> e vyakti mate connection banave -> ANSWER mokle.
//
//  gcall = null athva { groupId, groupName, type, status: 'ringing' | 'joined', startedAt, callerName }
//  peers = { userId: { name, stream } } - darek bija vyakti nu video/awaaj
//  activeCalls = { groupId: { type, participants: [{id, name}] } } - kaya group ma call chalu che (Join button)
// ======================================================================
export default function useGroupCall({ onError, busy }) {
  const [gcall, setGcall] = useState(null);
  const [peers, setPeers] = useState({});
  const [localStream, setLocalStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [activeCalls, setActiveCalls] = useState({});

  const gcallRef = useRef(null);
  const streamRef = useRef(null);
  const pcs = useRef(new Map()); // userId -> RTCPeerConnection
  const pendingIce = useRef(new Map()); // userId -> [candidate] (offer/answer pehla aavela)
  const busyRef = useRef(busy);
  busyRef.current = busy; // 1-to-1 call chalu hoy to group ring na vagaado

  const setCall = useCallback((next) => {
    gcallRef.current = next === null ? null : { ...gcallRef.current, ...next };
    setGcall(gcallRef.current);
  }, []);

  const setPeer = (id, patch) => setPeers((old) => ({ ...old, [id]: { ...old[id], ...patch } }));
  const removePeer = (id) => {
    pcs.current.get(id)?.close();
    pcs.current.delete(id);
    pendingIce.current.delete(id);
    setPeers((old) => {
      const { [id]: _, ...rest } = old;
      return rest;
    });
  };

  const cleanup = useCallback(() => {
    stopRing();
    pcs.current.forEach((pc) => pc.close());
    pcs.current.clear();
    pendingIce.current.clear();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLocalStream(null);
    setPeers({});
    setMuted(false);
    setCameraOff(false);
    setCall(null);
  }, [setCall]);

  // Ek vyakti sathe connection (1-to-1 na createPeer jevu j)
  const createPeer = (userId, name) => {
    const groupId = gcallRef.current.groupId;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcs.current.set(userId, pc);
    setPeer(userId, { name, stream: null });
    streamRef.current.getTracks().forEach((t) => pc.addTrack(t, streamRef.current));
    pc.ontrack = (e) => setPeer(userId, { stream: e.streams[0] });
    pc.onicecandidate = (e) =>
      e.candidate && socket.emit('call:signal', { to: userId, data: { group_id: groupId, candidate: e.candidate } });
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && !gcallRef.current?.startedAt) setCall({ startedAt: Date.now() });
      if (pc.connectionState === 'failed') removePeer(userId);
    };
    return pc;
  };

  const flushIce = async (userId) => {
    const pc = pcs.current.get(userId);
    for (const c of pendingIce.current.get(userId) || []) await pc.addIceCandidate(c).catch(() => {});
    pendingIce.current.delete(userId);
  };

  // ---------- Call sharu karo / chalu call ma join thao ----------
  const joinCall = async (groupId, type, groupName) => {
    if (gcallRef.current?.status === 'joined' || busyRef.current) return;
    stopRing();
    try {
      const stream = await getMedia(type);
      streamRef.current = stream;
      setLocalStream(stream);
    } catch (err) {
      setCall(null);
      return onError?.(err.message);
    }
    socket.emit('call:group-join', { group_id: groupId, type }, async (res) => {
      if (res?.error) {
        cleanup();
        return onError?.(res.error);
      }
      setCall({ groupId, groupName: res.group_name || groupName, type: res.type, status: 'joined', startedAt: null });
      // andar je loko che e darek ne OFFER
      for (const p of res.participants) {
        const pc = createPeer(p.id, p.name);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:signal', { to: p.id, data: { group_id: groupId, type: 'offer', sdp: offer.sdp } });
      }
    });
  };

  const leaveCall = () => {
    if (gcallRef.current?.status === 'joined') socket.emit('call:group-leave', { group_id: gcallRef.current.groupId });
    cleanup();
  };

  const declineRing = () => {
    if (gcallRef.current) socket.emit('call:group-decline', { group_id: gcallRef.current.groupId });
    cleanup();
  };

  const toggleMute = () => {
    const t = streamRef.current?.getAudioTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    setMuted(!t.enabled);
  };
  const toggleCamera = () => {
    const t = streamRef.current?.getVideoTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    setCameraOff(!t.enabled);
  };

  // ---------- Server na event ----------
  useEffect(() => {
    const inThisCall = (groupId) => gcallRef.current?.status === 'joined' && gcallRef.current.groupId === groupId;

    // Group ma koi e call sharu karyo -> ring (hu free hou to)
    const onRing = ({ group_id, group_name, type, name }) => {
      if (gcallRef.current || busyRef.current) return;
      setCall({ groupId: group_id, groupName: group_name, type, status: 'ringing', callerName: name, startedAt: null });
      startRing('incoming');
    };

    // Kaya group ma call chalu che / kon andar che
    const onState = ({ group_id, type, participants }) => {
      setActiveCalls((old) => {
        const next = { ...old };
        if (participants.length) next[group_id] = { type, participants };
        else delete next[group_id];
        return next;
      });
      // ring vagti hati ne call puro thai gayo -> ring bandh
      if (!participants.length && gcallRef.current?.status === 'ringing' && gcallRef.current.groupId === group_id) {
        cleanup();
        onError?.('Missed group call');
      }
    };

    const onPeerLeft = ({ group_id, user_id }) => inThisCall(group_id) && removePeer(user_id);

    // Navo vyakti aavyo: e offer mokalshe, tyare connection banavishu. Atyare fakt naam yaad rakho.
    const onPeerJoined = ({ group_id, user_id, name }) => {
      if (inThisCall(group_id)) setPeer(user_id, { name, stream: null });
    };

    // Mara bija tab e join/decline karyu -> aa tab ni ring bandh
    const onHandled = ({ group_id } = {}) => {
      if (group_id && gcallRef.current?.status === 'ringing' && gcallRef.current.groupId === group_id) cleanup();
    };

    const onSignal = async ({ from, data }) => {
      if (!data?.group_id || !inThisCall(data.group_id)) return;
      // SURAKSHA: fakt call ma aavela (server e "peer-joined" kahelu) vyakti no offer j lo
      if (!peersRef.current[from] && !pcs.current.has(from)) return;
      try {
        if (data.type === 'offer') {
          // navo aavnar e offer mokalyu -> enaa mate connection banavo ane answer aapo
          pcs.current.get(from)?.close();
          const pc = createPeer(from, peersName(from));
          await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
          await flushIce(from);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:signal', { to: from, data: { group_id: data.group_id, type: 'answer', sdp: answer.sdp } });
        } else if (data.type === 'answer') {
          const pc = pcs.current.get(from);
          if (!pc) return;
          await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
          await flushIce(from);
        } else if (data.candidate) {
          const pc = pcs.current.get(from);
          if (pc?.remoteDescription) await pc.addIceCandidate(data.candidate);
          else pendingIce.current.set(from, [...(pendingIce.current.get(from) || []), data.candidate]);
        }
      } catch (err) {
        console.error('Group call signal error:', err);
      }
    };

    // Page khule / reconnect thay tyare: kaya group ma call chalu che?
    const askActive = () =>
      socket.emit('call:group-active', (list) =>
        setActiveCalls(Object.fromEntries((list || []).map((c) => [c.group_id, { type: c.type, participants: c.participants }]))),
      );

    socket.on('call:group-ring', onRing);
    socket.on('call:group-state', onState);
    socket.on('call:group-peer-left', onPeerLeft);
    socket.on('call:group-peer-joined', onPeerJoined);
    socket.on('call:handled', onHandled);
    socket.on('call:signal', onSignal);
    socket.on('connect', askActive);
    if (socket.connected) askActive();
    return () => {
      socket.off('call:group-ring', onRing);
      socket.off('call:group-state', onState);
      socket.off('call:group-peer-left', onPeerLeft);
      socket.off('call:group-peer-joined', onPeerJoined);
      socket.off('call:handled', onHandled);
      socket.off('call:signal', onSignal);
      socket.off('connect', askActive);
    };
  }, [cleanup, setCall, onError]); // eslint-disable-line react-hooks/exhaustive-deps

  // peer nu naam (peer-joined thi aavyu hoy to)
  const peersRef = useRef(peers);
  peersRef.current = peers;
  const peersName = (id) => peersRef.current[id]?.name || 'Someone';

  // Tab bandh -> server jaate disconnect par kadhi nakhe che (backend), etle ahi kai nahi
  return {
    gcall,
    peers,
    localStream,
    muted,
    cameraOff,
    activeCalls,
    joinCall,
    leaveCall,
    declineRing,
    toggleMute,
    toggleCamera,
  };
}
