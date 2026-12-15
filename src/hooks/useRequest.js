import { useState } from 'react';

// Form nu request: run(fn) chalavo -> busy, ane bhool hoy to error nu lakhan.
// Safal thay to true. err.status nathi = server sudhi request j na pahochi.
export default function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (err) {
      setError(err.status ? err.message : "Can't connect to server. Is the backend running?");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, setError, run };
}
