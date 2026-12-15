import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { startRing, stopRing } from '../utils/ringtone';

// ======================================================================
//  Voice / Video call (WebRTC) - 1 to 1
//
//  call = null (koi call nathi) athva:
//    { peerId, peerName, type: 'audio'|'video', direction: 'out'|'in',
//      status: 'calling' | 'ringing' | 'connecting' | 'active', startedAt }
//      calling    = me call karyo, samne vage che
//      ringing    = mane call aave che (Accept / Decline)
//      connecting = upadyo, be browser jodaay che
//      active     = vaat chalu (samay gane che)
// ======================================================================

// STUN: dar browser ne potanu "internet address" shodhva madad kare (Google no free server)
export const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const RING_TIMEOUT_MS = 30000; // 30 second koi na upade to "No answer"

// ---------------------------------------------------------------
// STEP 2: Mic / camera chalu karo (browser "Allow?" puchhe)
// ---------------------------------------------------------------
//    small = group call: dar vyakti ne alag video jay, etle nanu rakho (phone / net par bhar ochho)
export async function getMedia(type, { small = false } = {}) {
  const size = small ? { width: { ideal: 640 }, height: { ideal: 480 } } : { width: { ideal: 1280 }, height: { ideal: 720 } };
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Calls need a secure (https) link or localhost');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: type === 'video' ? { ...size, facingMode: 'user' } : false,
    });
  } catch (err) {
    if (err.name === 'NotAllowedError') throw new Error('Allow microphone/camera access to make calls');
    if (err.name === 'NotFoundError') throw new Error(type === 'video' ? 'No camera or microphone found' : 'No microphone found');
    if (err.name === 'NotReadableError') throw new Error('Your camera/microphone is being used by another app');
    throw new Error('Could not start microphone/camera');
  }
}

export default function useCall({ onError, busy }) {
  const [call, setCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const callRef = useRef(null); // socket na event ma haal ni call (state juni na pade)
  const pcRef = useRef(null); // RTCPeerConnection
  const streamRef = useRef(null); // maro mic/camera
  const pendingIce = useRef([]); // offer/answer pehla aavela ICE (pachhi umerishu)
  const ringTimer = useRef(null);
  const dropTimer = useRef(null);
  const busyRef = useRef(busy);
  busyRef.current = busy; // group call ma chhu? to 1-to-1 call "busy"

  const update = useCallback((next) => {
    callRef.current = next === null ? null : { ...callRef.current, ...next };
    setCall(callRef.current);
  }, []);

  // Badhu bandh: mic/camera, connection, ring, timer
  const cleanup = useCallback(() => {
    stopRing();
    clearTimeout(ringTimer.current);
    clearTimeout(dropTimer.current);
    pcRef.current?.close();
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    pendingIce.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    update(null);
  }, [update]);

  const signal = (data) => socket.emit('call:signal', { to: callRef.current?.peerId, data });

  // ---------------------------------------------------------------
  // STEP 3: Be browser ne jodo (RTCPeerConnection)
  // ---------------------------------------------------------------
  const createPeer = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    // maro awaaj/video connection ma muko -> samne vala ne jaay
    streamRef.current.getTracks().forEach((track) => pc.addTrack(track, streamRef.current));

    // samne vala no awaaj/video aave tyare
    pc.ontrack = (e) => setRemoteStream(e.streams[0]);

    // STEP 4: ICE - "mane aa rasta thi pahonchi shakay" (address) - malta j samne mokalo
    pc.onicecandidate = (e) => e.candidate && signal({ candidate: e.candidate });

    // Jodan ni sthiti
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        clearTimeout(dropTimer.current);
        if (callRef.current?.status !== 'active') update({ status: 'active', startedAt: Date.now() });
      }
      // thodi var tutyu (network jhatko) -> 10 second raah, pachhi kapi nakho
      if (state === 'disconnected') {
        clearTimeout(dropTimer.current);
        dropTimer.current = setTimeout(() => endCall('Call disconnected'), 10000);
      }
      if (state === 'failed') endCall('Could not connect the call');
    };
    return pc;
  }, [update]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remote description aavi gayu? to rah joti ICE umero
  const flushIce = async () => {
    const pc = pcRef.current;
    for (const c of pendingIce.current) await pc.addIceCandidate(c).catch(() => {});
    pendingIce.current = [];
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
    startRing('outgoing');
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
      const stream = await getMedia(c.type);
      streamRef.current = stream;
      setLocalStream(stream);
    } catch (err) {
      socket.emit('call:reject', { to: c.peerId });
      cleanup();
      return onError?.(err.message);
    }
    createPeer(); // offer ni raah juo (call karnar mokalshe)
    update({ status: 'connecting' });
    socket.emit('call:accept', { to: c.peerId });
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
      if (callRef.current || busyRef.current) {
        socket.emit('call:reject', { to: from, busy: true }); // hu biji call ma chhu
        return;
      }
      update({ peerId: from, peerName: name, type, direction: 'in', status: 'ringing', startedAt: null });
      startRing('incoming');
    };

    // Samne vale upadyo -> hu "offer" banavi ne mokalu
    const onAccepted = async ({ from }) => {
      if (!isMyPeer(from) || callRef.current.status !== 'calling') return;
      stopRing();
      clearTimeout(ringTimer.current);
      update({ status: 'connecting' });
      const pc = createPeer();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      signal({ type: 'offer', sdp: offer.sdp });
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

    // STEP 3 + 4: offer / answer / ice
    const onSignal = async ({ from, data }) => {
      if (data?.group_id || !isMyPeer(from) || !pcRef.current) return; // group call na sandesh nahi
      const pc = pcRef.current;
      try {
        if (data.type === 'offer') {
          await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
          await flushIce();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          signal({ type: 'answer', sdp: answer.sdp });
        } else if (data.type === 'answer') {
          await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
          await flushIce();
        } else if (data.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
          else pendingIce.current.push(data.candidate); // haju offer/answer nathi aavyu
        }
      } catch (err) {
        console.error('Call signal error:', err);
      }
    };

    socket.on('call:incoming', onIncoming);
    socket.on('call:accepted', onAccepted);
    socket.on('call:rejected', onRejected);
    socket.on('call:ended', onEnded);
    socket.on('call:handled', onHandled);
    socket.on('call:signal', onSignal);
    return () => {
      socket.off('call:incoming', onIncoming);
      socket.off('call:accepted', onAccepted);
      socket.off('call:rejected', onRejected);
      socket.off('call:ended', onEnded);
      socket.off('call:handled', onHandled);
      socket.off('call:signal', onSignal);
    };
  }, [cleanup, createPeer, update, onError]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tab bandh / refresh thay tyare samne vala ne "kapyo" kaho
  useEffect(() => {
    const onUnload = () => callRef.current && socket.emit('call:end', { to: callRef.current.peerId });
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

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
  };
}
