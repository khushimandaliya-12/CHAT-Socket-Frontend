import { useCallback, useEffect, useRef, useState } from 'react';

// Call ma aagal no (user) / pachhal no (environment) camera badlo.
// Mute ke call par asar nahi: e j stream ma fakt video track badlay che, samne vala ne pan navu video jay.
//   streamRef = maro mic/camera, meshRef = jodan (utils/callMesh.js), size = { width, height }
export default function useCameraSwitch({ streamRef, meshRef, localStream, size, onError }) {
  const [facing, setFacingState] = useState('user');
  const [canSwitch, setCanSwitch] = useState(false); // ek thi vadhu camera hoy to j button
  const [switching, setSwitching] = useState(false);
  const facingRef = useRef('user');
  const busyRef = useRef(false);

  const setFacing = useCallback((next) => {
    facingRef.current = next;
    setFacingState(next);
  }, []);

  // Camera ni permission male pachhi j ganatri sachi aave
  useEffect(() => {
    if (!localStream?.getVideoTracks().length) return setCanSwitch(false);
    let alive = true;
    navigator.mediaDevices
      .enumerateDevices()
      .then((list) => alive && setCanSwitch(list.filter((d) => d.kind === 'videoinput').length > 1))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [localStream]);

  const switchCamera = async () => {
    const stream = streamRef.current;
    const old = stream?.getVideoTracks()[0];
    if (!old || busyRef.current) return;
    busyRef.current = true;
    setSwitching(true);

    const open = async (side) => {
      const fresh = await navigator.mediaDevices.getUserMedia({ video: { ...size, facingMode: { exact: side } } });
      return { side, track: fresh.getVideoTracks()[0] };
    };
    const now = facingRef.current;
    const other = now === 'user' ? 'environment' : 'user';
    old.stop(); // phone ma ek vakhte ek j camera khule
    try {
      const next = await open(other).catch(() => {
        onError?.(other === 'user' ? 'Front camera is not available' : 'Back camera is not available');
        return open(now); // na khulyo -> hato e j pachho
      });
      if (streamRef.current !== stream) return next.track.stop(); // aatli var ma call kapayo
      next.track.enabled = old.enabled; // "Camera off" hatu to em j rahe
      stream.removeTrack(old);
      stream.addTrack(next.track);
      meshRef.current?.replaceVideo(next.track);
      setFacing(next.side);
    } catch {
      onError?.('Could not start the camera');
    } finally {
      busyRef.current = false;
      setSwitching(false);
    }
  };

  return { facing, facingRef, setFacing, canSwitch, switching, switchCamera };
}
