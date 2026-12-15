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
    const err = new Error(data.error || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}

// File (photo vagere) Blob tarike lavo, token sathe. (View once photo: POST karine ek j vaar male)
export async function apiBlob(path, { method = 'GET' } = {}) {
  const headers = {};
  const token = getSession()?.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { method, headers, cache: 'no-store' });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return res.blob();
}

// File upload (form-data). fetch upload ni progress nathi aapto, etle XMLHttpRequest vapriye.
// onProgress(0..100) upload thata vaare vaar aave che.
export function apiUpload(path, file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${path}`);
    const token = getSession()?.token;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      const err = new Error(data.error || 'File upload failed');
      err.status = xhr.status;
      reject(err);
    };
    xhr.onerror = () => reject(new Error("Can't connect to server"));
    xhr.send(form);
  });
}
