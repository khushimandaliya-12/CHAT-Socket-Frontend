import { useEffect, useRef, useState } from 'react';
import { voiceFileName } from '../utils/file';

// Mic thi voice record karva no hook.
//   start()  -> record chalu (pehli vaar browser mic ni permission mangse)
//   stop()   -> record bandh, ane Promise ma File aape (upload karva taiyar)
//   cancel() -> record bandh, kai nahi aape
// Dhyan: browser mic fakt "localhost" ke "https" par j aape. http://192.168.x.x par nahi chale.
export default function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  // Mic bandh karo (browser ma lal mic nu nishan jatu rahe)
  const cleanup = () => {
    clearInterval(timerRef.current);
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    recorderRef.current = null;
    setRecording(false);
    setSeconds(0);
  };

  // Component bandh thay tyare mic chalu na rahi jaay
  useEffect(() => cleanup, []);

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Mic doesn't work on this browser/URL. Open the app on localhost or https.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (err) {
      // Browser error nu naam joi ne sachu karan batavo
      const messages = {
        NotFoundError: 'No microphone found. Connect a mic or headset and try again.',
        NotAllowedError:
          'Microphone access is blocked. Click 🔒 in the address bar and set Microphone to "Allow" (also enable it in Windows Settings > Privacy > Microphone).',
        NotReadableError: 'Mic is being used by another app (Zoom / Teams / Meet). Close it and try again.',
      };
      setError(messages[err?.name] || `Couldn't start mic (${err?.name || 'unknown error'})`);
    }
  };

  const stop = () =>
    new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder) return resolve(null);
      recorder.onstop = () => {
        const type = (recorder.mimeType || 'audio/webm').split(';')[0]; // "audio/webm;codecs=opus" -> "audio/webm"
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunksRef.current, { type });
        cleanup();
        resolve(blob.size ? new File([blob], voiceFileName(ext), { type }) : null);
      };
      recorder.stop();
    });

  const cancel = () => {
    if (recorderRef.current) {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    cleanup();
  };

  return { recording, seconds, error, start, stop, cancel };
}
