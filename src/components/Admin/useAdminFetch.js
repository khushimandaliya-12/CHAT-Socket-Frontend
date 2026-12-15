import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';

// Admin panel na dar tab mate: path mathi data lavo, loading / error, ane reload() (kaam pachhi taju).
export default function useAdminFetch(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setLoading(true);
    return apiFetch(path)
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}

// Admin kaam (ban, delete...) chalavo: bhool hoy to lakhan pachhu, nahi to null
export async function adminAction(path, method = 'POST', body) {
  try {
    return { data: await apiFetch(path, { method, body }) };
  } catch (err) {
    return { error: err.message };
  }
}
