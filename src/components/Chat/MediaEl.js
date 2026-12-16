import { useEffect, useRef, useState } from 'react';

// <video> / <audio> ma MediaStream muko (React ma srcObject sidhu nathi lagatu).
// Refresh pachhi browser kyarek awaaj jate chalu na thava de -> "Tap for sound", screen par game tya tap kare etle chalu.
function MediaEl({ stream, kind = 'video', ...props }) {
  const ref = useRef(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.srcObject === stream) return;
    el.srcObject = stream || null;
    setBlocked(false);
    if (stream) el.play()?.catch((err) => err.name === 'NotAllowedError' && setBlocked(true));
  }, [stream]);

  useEffect(() => {
    if (!blocked) return undefined;
    const retry = () =>
      ref.current
        ?.play()
        .then(() => setBlocked(false))
        .catch(() => {});
    document.addEventListener('click', retry);
    return () => document.removeEventListener('click', retry);
  }, [blocked]);

  return (
    <>
      {kind === 'audio' ? <audio ref={ref} autoPlay /> : <video ref={ref} autoPlay playsInline {...props} />}
      {blocked && <span className="tap-sound">🔇 Tap for sound</span>}
    </>
  );
}

export default MediaEl;
