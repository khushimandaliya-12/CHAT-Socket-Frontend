import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import useCameraSwitch from './useCameraSwitch';
import { createCallMesh } from '../utils/callMesh';
import { mediaFlags, saveCall, takeSavedCall } from '../utils/savedCall';
import { startDialling, startRing, stopRing } from '../utils/tones';

// ======================================================================
//  Voice / Video call (WebRTC) - 1 to 1
//
//  call = null (koi call nathi) athva:
//    { peerId, peerName, type: 'audio'|'video', direction: 'out'|'in',
//      status: 'calling' | 'ringing' | 'connecting' | 'active', startedAt, reconnecting }
//      calling    = me call karyo, samne vage che
//      ringing    = mane call aave che (Accept / Decline)
//      connecting = upadyo, be browser jodaay che
//      active     = vaat chalu (samay gane che). reconnecting = net gayu / samne vale refresh karyu
//  Jodan (WebRTC) utils/callMesh.js ma che (group call sathe ek j).
// ======================================================================

// STUN: dar browser ne potanu "internet address" shodhva madad kare (Google no free server)
export const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const RING_TIMEOUT_MS = 30000; // 30 second koi na upade to "No answer"
const CONNECT_LIMIT_MS = 30000; // aatla samay ma na jodaay / pachhu na jodaay to call bandh

// ---------------------------------------------------------------
// STEP 2: Mic / camera chalu karo (browser "Allow?" puchhe)
// ---------------------------------------------------------------
//    small = group call: dar vyakti ne alag video jay, etle nanu rakho (phone / net par bhar ochho)
//    facing = 'user' (aagal no camera) | 'environment' (pachhal no)
export const VIDEO_SIZE = { width: { ideal: 1280 }, height: { ideal: 720 } };
export const SMALL_VIDEO_SIZE = { width: { ideal: 640 }, height: { ideal: 480 } };

export async function getMedia(type, { small = false, facing = 'user' } = {}) {
  const size = small ? SMALL_VIDEO_SIZE : VIDEO_SIZE;
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Calls need a secure (https) link or localhost');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: type === 'video' ? { ...size, facingMode: facing } : false,
    });
  } catch (err) {
    if (err.name === 'NotAllowedError') throw new Error('Allow microphone/camera access to make calls');
    if (err.name === 'NotFoundError') throw new Error(type === 'video' ? 'No camera or microphone found' : 'No microphone found');
    if (err.name === 'NotReadableError') throw new Error('Your camera/microphone is being used by another app');
    throw new Error('Could not start microphone/camera');
  }
}

// ringTone({ type, id }, 'audio' | 'video') -> aavta call nu sound (chat mate alag hoy shake)
export default function useCall({ onError, busy, ringTone }) {
  const [call, setCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const callRef = useRef(null); // socket na event ma haal ni call (state juni na pade)
  const meshRef = useRef(null); // samne vala sathe nu jodan (utils/callMesh.js)
  const streamRef = useRef(null); // maro mic/camera
  const ringTimer = useRef(null);
  const dropTimer = useRef(null);
  const busyRef = useRef(busy);
  busyRef.current = busy; // group call ma chhu? to 1-to-1 call "busy"

  const ringToneRef = useRef(ringTone);
  ringToneRef.current = ringTone;

  const camera = useCameraSwitch({ streamRef, meshRef, localStream, size: VIDEO_SIZE, onError });
  const { setFacing, facingRef } = camera;

  const update = useCallback((next) => {
    callRef.current = next === null ? null : { ...callRef.current, ...next };
    setCall(callRef.current);
  }, []);

  // Badhu bandh: mic/camera, connection, ring, timer
  const cleanup = useCallback(() => {
    stopRing();
    clearTimeout(ringTimer.current);
    clearTimeout(dropTimer.current);
    dropTimer.current = null;
    meshRef.current?.close();
    meshRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    setFacing('user');
    update(null);
  }, [update, setFacing]);

  // ---------------------------------------------------------------
  // STEP 3 + 4: samne vala sathe jodan. Offer / answer / ICE ane fari prayatna callMesh sambhale.
  // ---------------------------------------------------------------
  const openConnection = () => {
    const { peerId, peerName } = callRef.current;
    const onChange = (peers) => {
      const peer = peers[peerId];
      setRemoteStream(peer?.stream || null);
      if (peer?.status === 'connected') {
        clearTimeout(dropTimer.current);
        dropTimer.current = null;
        update({ status: 'active', reconnecting: false, startedAt: callRef.current.startedAt || Date.now() });
        return;
      }
      // Haju nathi jodayu / tutyu: thodi raah (net jhatko, samne vale refresh karyu), pachhi bandh
      const wasTalking = callRef.current.status === 'active';
      if (wasTalking) update({ reconnecting: true });
      if (!dropTimer.current) {
        const message = wasTalking ? 'Call disconnected' : 'Could not connect the call';
        dropTimer.current = setTimeout(() => endCall(message), CONNECT_LIMIT_MS);
      }
    };
    meshRef.current?.close();
    meshRef.current = createCallMesh({
      iceServers: ICE_SERVERS,
      localStream: streamRef.current,
      send: (to, data) => socket.emit('call:signal', { to, data }),
      onChange,
    });
    meshRef.current.add(peerId, peerName);
  };

  // Chalu call mate mic/camera. false = aatli var ma call kapai gayo
  const openMedia = async (type, facing = 'user') => {
    const stream = await getMedia(type, { facing });
    if (!callRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    streamRef.current = stream;
    setLocalStream(stream);
    return true;
  };

  // ---------- Hu call karu chhu ----------
  const startCall = async (user, type) => {
    if (callRef.current) return;
    try {
      const stream = await getMedia(type);
      streamRef.current = stream;
      setLocalStream(stream);
    } catch (err) {
      return onError?.(err.message);
    }
    update({ peerId: user.id, peerName: user.name, type, direction: 'out', status: 'calling', startedAt: null });
    startDialling();
    socket.emit('call:invite', { to: user.id, type }, (res) => {
      if (res?.error) {
        cleanup();
        onError?.(res.error);
      }
    });
    // koi na upade
    ringTimer.current = setTimeout(() => {
      if (callRef.current?.status === 'calling') endCall('No answer');
    }, RING_TIMEOUT_MS);
  };

  // ---------- Mane call aavyo: upadu ----------
  const acceptCall = async () => {
    const c = callRef.current;
    if (!c || c.status !== 'ringing') return;
    stopRing();
    try {
      if (!(await openMedia(c.type))) return;
    } catch (err) {
      socket.emit('call:reject', { to: c.peerId });
      cleanup();
      return onError?.(err.message);
    }
    openConnection(); // offer ni raah juo (call karnar mokalshe)
    update({ status: 'connecting' });
    socket.emit('call:accept', { to: c.peerId });
  };

  // ---------- Refresh pachhi: e j call ma pachha. saved = { call, muted, cameraOff, facing } ----------
  const resumeCall = async (saved) => {
    const { peerId, type } = saved.call;
    update({ ...saved.call, status: 'connecting' });
    try {
      if (!(await openMedia(type, saved.facing))) return;
      setFacing(saved.facing);
    } catch (err) {
      return endCall(err.message);
    }
    if (saved.muted) toggleMute();
    if (saved.cameraOff) toggleCamera();
    openConnection();
    socket.timeout(10000).emit('call:resume', { to: peerId, reload: true }, (err, res) => {
      if (callRef.current?.peerId !== peerId) return; // aatli var ma kapyo
      if (err || res.error) return endCall(res?.error || 'Call disconnected');
      meshRef.current?.call(peerId);
    });
  };

  const rejectCall = () => {
    if (callRef.current) socket.emit('call:reject', { to: callRef.current.peerId });
    cleanup();
  };

  // Kapo (koi pan sthiti ma). reason = mane batavvano sandesh (jem ke "No answer")
  const endCall = (reason) => {
    // 'no_answer' -> history ma 'No answer' (baki 'kapyo')
    if (callRef.current) socket.emit('call:end', { to: callRef.current.peerId, reason: reason === 'No answer' ? 'no_answer' : undefined });
    cleanup();
    if (typeof reason === 'string') onError?.(reason);
  };

  const toggleMute = () => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  };

  const toggleCamera = () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  };

  // ---------- Server thi aavta call event (STEP 1 na backend sathe vaat) ----------
  useEffect(() => {
    const isMyPeer = (from) => callRef.current && callRef.current.peerId === from;

    const onIncoming = ({ from, name, type }) => {
      if (callRef.current?.status === 'ringing' && callRef.current.peerId === from) return; // e j ring fari aavi (net pachhu aavyu)
      if (callRef.current || busyRef.current) {
        socket.emit('call:reject', { to: from, busy: true }); // hu biji call ma chhu
        return;
      }
      update({ peerId: from, peerName: name, type, direction: 'in', status: 'ringing', startedAt: null });
      startRing(() => ringToneRef.current({ type: 'user', id: from }, type));
    };

    // Samne vale upadyo -> hu "offer" banavi ne mokalu
    const onAccepted = ({ from }) => {
      if (!isMyPeer(from) || callRef.current.status !== 'calling') return;
      stopRing();
      clearTimeout(ringTimer.current);
      update({ status: 'connecting' });
      openConnection();
      meshRef.current.call(from);
    };

    const onRejected = ({ from, busy }) => {
      if (!isMyPeer(from)) return;
      const name = callRef.current.peerName || 'User'; // cleanup pachhi naam nahi male
      cleanup();
      onError?.(busy ? `${name} is on another call` : 'Call declined');
    };

    const onEnded = ({ from }) => {
      if (!isMyPeer(from)) return;
      const wasRinging = callRef.current.status === 'ringing';
      cleanup();
      if (wasRinging) onError?.('Missed call');
    };

    // Mara bija tab/phone e upadyo ke na padi -> aa tab ni ring bandh
    const onHandled = ({ group_id } = {}) => {
      if (group_id) return; // group call no sandesh - useGroupCall sambhale
      if (callRef.current?.status === 'ringing') cleanup();
    };

    const onSignal = ({ from, data }) => {
      if (data && !data.group_id && isMyPeer(from)) meshRef.current?.handleSignal(from, data); // group na sandesh nahi
    };

    // Samne vale refresh karyu ne pachho aavyo: junu jodan kadho, e navo offer mokalshe
    const onPeerResumed = ({ from }) => {
      if (isMyPeer(from) && streamRef.current) openConnection();
    };

    // Maru net pachhu aavyu: server ne kaho "hu haju call ma chhu" (awaaj/video nu jodan callMesh jate sudhare)
    const onConnect = () => {
      if (callRef.current?.status === 'active') socket.emit('call:resume', { to: callRef.current.peerId });
    };

    socket.on('call:incoming', onIncoming);
    socket.on('call:accepted', onAccepted);
    socket.on('call:rejected', onRejected);
    socket.on('call:ended', onEnded);
    socket.on('call:handled', onHandled);
    socket.on('call:signal', onSignal);
    socket.on('call:peer-resumed', onPeerResumed);
    socket.on('connect', onConnect);
    return () => {
      socket.off('call:incoming', onIncoming);
      socket.off('call:accepted', onAccepted);
      socket.off('call:rejected', onRejected);
      socket.off('call:ended', onEnded);
      socket.off('call:handled', onHandled);
      socket.off('call:signal', onSignal);
      socket.off('call:peer-resumed', onPeerResumed);
      socket.off('connect', onConnect);
    };
  }, [cleanup, update, onError]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const saved = takeSavedCall('direct');
    if (saved) resumeCall(saved);

    // Refresh / tab bandh: vaat chalu hoy to yaad rakho (pachha jodaishu), ring vagti hoy to kapo
    const onPageHide = () => {
      const c = callRef.current;
      if (!c) return;
      if (c.status === 'calling' || c.status === 'ringing') return socket.emit('call:end', { to: c.peerId });
      saveCall('direct', {
        call: { peerId: c.peerId, peerName: c.peerName, type: c.type, direction: c.direction, startedAt: c.startedAt },
        ...mediaFlags(streamRef.current, saved),
        facing: streamRef.current ? facingRef.current : saved?.facing,
      });
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      if (callRef.current) endCall(); // screen j bandh thai (logout / admin panel)
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    call,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
    camera,
  };
}
