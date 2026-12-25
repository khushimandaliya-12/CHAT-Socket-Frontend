import { useEffect, useRef, useState } from 'react';

const SPEEDS = [1, 1.5, 2];

// Voice message: player + speed button (1x -> 1.5x -> 2x -> 1x). Vagta vagta pan badlay.
function VoicePlayer({ src }) {
  const ref = useRef(null);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    ref.current.defaultPlaybackRate = speed; // file fari load thay to pan e j speed
    ref.current.playbackRate = speed;
  }, [speed]);

  const next = () => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]);

  return (
    <div className="msg-voice">
      <audio ref={ref} className="msg-audio" src={src} controls preload="metadata" />
      <button type="button" className="voice-speed" onClick={next} title="Playback speed" aria-label={`Playback speed ${speed}x`}>
        {speed}x
      </button>
    </div>
  );
}

export default VoicePlayer;
