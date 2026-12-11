import { API_URL } from '../config';
import { getSession } from '../utils/session';

// Backend ne request mokalo. Token hoy to "Authorization: Bearer <token>" header aapo-aap jode.
// Response ok na hoy to error throw kare. error.status ma 401 hoy to login fari karvu pade.
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getSession()?.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Kaik bhool thai');
    err.status = res.status;
    throw err;
  }
  return data;
}
