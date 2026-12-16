import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { createCallMesh } from '../utils/callMesh';
import { mediaFlags, saveCall, takeSavedCall } from '../utils/savedCall';
import { startRing, stopRing } from '../utils/tones';
import { getMedia, ICE_SERVERS, SMALL_VIDEO_SIZE } from './useCall';
import useCameraSwitch from './useCameraSwitch';

// ======================================================================
//  GROUP voice / video call - vadhu ma vadhu 6 loko
//  Jodan (WebRTC) utils/callMesh.js ma che. Ahi: ring, join, leave, net pachhu aave tyare rejoin.
//
//  gcall = null athva { groupId, groupName, type, status, startedAt, callerId, callerName }
//     status: 'ringing' (mane aave che) | 'joining' (camera / server ni raah) | 'joined'
//  peers = { userId: { name, stream, status } }
//  activeCalls = { groupId: { type, participants: [{id, name}] } } - kaya group ma call chalu che (Join button)
// ======================================================================
const RING_TIMEOUT_MS = 30000; // 1-to-1 jetlu j; pachhi pan chat ma "Join" rahe
const JOIN_TIMEOUT_MS = 10000;
const END_MESSAGES = { no_answer: 'No one joined the call', ended: 'Group call ended' };

export default function useGroupCall({ onError, busy, ringTone }) {
  const [gcall, setGcall] = useState(null);
  const [peers, setPeers] = useState({});
  const [localStream, setLocalStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [activeCalls, setActiveCalls] = useState({});

  const gcallRef = useRef(null); // socket na event ma haal ni call (state juni na pade)
  const streamRef = useRef(null);
  const meshRef = useRef(null);
  const attempt = useRef(0); // dar join / cleanup par vadhe -> juna join no modo javab avgano
  const resumed = useRef(null); // refresh pachhi je call pacho kholyo
  const ringTimer = useRef(null);
  const busyRef = useRef(busy);
  busyRef.current = busy; // 1-to-1 call chalu hoy to group ring na vagaado

  const ringToneRef = useRef(ringTone);
  ringToneRef.current = ringTone; // aavta call nu sound (useCall jevu j)

  const camera = useCameraSwitch({ streamRef, meshRef, localStream, size: SMALL_VIDEO_SIZE, onError });
  const { setFacing, facingRef } = camera;

  const setCall = useCallback((next) => {
    gcallRef.current = next === null ? null : { ...gcallRef.current, ...next };
    setGcall(gcallRef.current);
  }, []);

  const silenceRing = useCallback(() => {
    clearTimeout(ringTimer.current);
    stopRing();
  }, []);

  const cleanup = useCallback(() => {
    attempt.current += 1;
    silenceRing();
    meshRef.current?.close();
    meshRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLocalStream(null);
    setPeers({});
    setMuted(false);
    setCameraOff(false);
    setFacing('user');
    setCall(null);
  }, [setCall, setFacing, silenceRing]);

  const closeWith = useCallback(
    (message) => {
      cleanup();
      onError?.(message);
    },
    [cleanup, onError],
  );

  // Server ne "hu andar aavu" kaho, pachhi andar je hoy e darek ne jodo
  const enterRoom = useCallback(
    ({ rejoin }) => {
      const { groupId, type } = gcallRef.current;
      const mine = ++attempt.current;
      socket.timeout(JOIN_TIMEOUT_MS).emit('call:group-join', { group_id: groupId, type, rejoin }, (err, res) => {
        if (mine !== attempt.current) return; // aatli var ma cut karyu
        if (err || res.error) {
          socket.emit('call:group-leave', { group_id: groupId });
          return closeWith(res?.error || 'Could not join the call. Try again');
        }
        meshRef.current?.close();
        const mesh = createCallMesh({
          iceServers: ICE_SERVERS,
          localStream: streamRef.current,
          send: (to, data) => socket.emit('call:signal', { to, data: { ...data, group_id: groupId } }),
          onChange: (next) => {
            setPeers(next);
            const connected = Object.values(next).some((p) => p.status === 'connected');
            if (connected && !gcallRef.current?.startedAt) setCall({ startedAt: Date.now() });
          },
        });
        meshRef.current = mesh;
        setPeers({});
        setCall({ groupName: res.group_name, type: res.type, status: 'joined' });
        res.participants.forEach((p) => {
          mesh.add(p.id, p.name);
          mesh.call(p.id);
        });
      });
    },
    [closeWith, setCall],
  );

  // Camera / mic kholo ane room ma jao. info = { groupId, groupName, type, startedAt }
  const openCall = async (info, { rejoin = false, muted: mute = false, cameraOff: noCamera = false, facing = 'user' } = {}) => {
    silenceRing();
    // Screen turant badlo: be vaar dabavay nahi, ane Leave pan thai shake
    setCall({ ...info, status: 'joining' });
    const mine = ++attempt.current;
    try {
      const stream = await getMedia(info.type, { small: true, facing });
      if (mine !== attempt.current) return stream.getTracks().forEach((t) => t.stop()); // camera khulta pehla cut karyu
      stream.getAudioTracks().forEach((t) => (t.enabled = !mute));
      stream.getVideoTracks().forEach((t) => (t.enabled = !noCamera));
      streamRef.current = stream;
      setMuted(mute);
      setCameraOff(noCamera);
      setFacing(facing);
      setLocalStream(stream);
    } catch (err) {
      if (mine === attempt.current) closeWith(err.message);
      return;
    }
    enterRoom({ rejoin });
  };

  // ---------- Call sharu karo / chalu call ma join thao ----------
  const joinCall = (groupId, type, groupName) => {
    if (busyRef.current || (gcallRef.current && gcallRef.current.status !== 'ringing')) return;
    openCall({ groupId, groupName, type, startedAt: null });
  };

  const leaveCall = () => {
    if (gcallRef.current) socket.emit('call:group-leave', { group_id: gcallRef.current.groupId });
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
    const isRinging = (groupId) => gcallRef.current?.status === 'ringing' && gcallRef.current.groupId === groupId;
    // Aa j call no mesh (hu andar hou to)
    const meshOf = (groupId) => (gcallRef.current?.groupId === groupId ? meshRef.current : null);

    // Group ma koi e call sharu karyo -> ring (hu free hou to)
    const onRing = ({ group_id, group_name, type, from, name }) => {
      if (gcallRef.current || busyRef.current) return;
      setCall({ groupId: group_id, groupName: group_name, type, status: 'ringing', callerId: from, callerName: name, startedAt: null });
      startRing(() => ringToneRef.current({ type: 'group', id: group_id }, type));
      ringTimer.current = setTimeout(() => isRinging(group_id) && closeWith('Missed group call'), RING_TIMEOUT_MS);
    };

    // Kaya group ma call chalu che / kon andar che
    const onState = ({ group_id, type, participants }) => {
      setActiveCalls((old) => {
        const { [group_id]: _, ...rest } = old;
        return participants.length ? { ...rest, [group_id]: { type, participants } } : rest;
      });
      if (!participants.length && isRinging(group_id)) closeWith('Missed group call');
    };

    const onPeerJoined = ({ group_id, user_id, name }) => meshOf(group_id)?.add(user_id, name); // offer e mokalshe
    const onPeerLeft = ({ group_id, user_id }) => meshOf(group_id)?.remove(user_id);
    const onSignal = ({ from, data }) => data?.group_id && meshOf(data.group_id)?.handleSignal(from, data);

    const onEnded = ({ group_id, reason }) => {
      if (gcallRef.current?.groupId === group_id) closeWith(END_MESSAGES[reason] || END_MESSAGES.ended);
    };
    const onMoved = ({ group_id }) => {
      if (gcallRef.current?.groupId === group_id) closeWith('You joined this call on another device');
    };
    // Mara bija tab e join/decline karyu -> aa tab ni ring bandh
    const onHandled = ({ group_id } = {}) => isRinging(group_id) && cleanup();

    // Page khule / net pachhu aave: kaya group ma call chalu che? Hu call ma hato to pachho jodau.
    const onConnect = () => {
      socket.emit('call:group-active', (list) =>
        setActiveCalls(Object.fromEntries((list || []).map((c) => [c.group_id, { type: c.type, participants: c.participants }]))),
      );
      if (gcallRef.current?.status === 'joined') enterRoom({ rejoin: true });
    };

    // Refresh: call yaad rakho, page khulta j pachha jodaishu (niche). Tab bandh kari hoy to server 20 second pachhi kadhe.
    const onPageHide = () => {
      const c = gcallRef.current;
      if (!c || c.status === 'ringing') return;
      saveCall('group', {
        call: { groupId: c.groupId, groupName: c.groupName, type: c.type, startedAt: c.startedAt },
        ...mediaFlags(streamRef.current, resumed.current),
        facing: streamRef.current ? facingRef.current : resumed.current?.facing,
      });
    };

    const events = {
      'call:group-ring': onRing,
      'call:group-state': onState,
      'call:group-peer-joined': onPeerJoined,
      'call:group-peer-left': onPeerLeft,
      'call:group-ended': onEnded,
      'call:group-moved': onMoved,
      'call:handled': onHandled,
      'call:signal': onSignal,
      connect: onConnect,
    };
    Object.entries(events).forEach(([name, fn]) => socket.on(name, fn));
    window.addEventListener('pagehide', onPageHide);
    if (socket.connected) onConnect();
    return () => {
      Object.entries(events).forEach(([name, fn]) => socket.off(name, fn));
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [cleanup, closeWith, enterRoom, setCall, facingRef]);

  // Refresh pachhi: chalu call ma pachha. Screen j bandh thai (logout / admin panel) -> call chhodo.
  useEffect(() => {
    const saved = takeSavedCall('group');
    resumed.current = saved;
    if (saved) openCall(saved.call, { rejoin: true, muted: saved.muted, cameraOff: saved.cameraOff, facing: saved.facing });
    return () => {
      if (gcallRef.current && gcallRef.current.status !== 'ringing') leaveCall();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    gcall,
    inCall: Boolean(gcall) && gcall.status !== 'ringing',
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
    camera,
  };
}
