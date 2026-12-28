const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '');
const API_ORIGIN = API_BASE.startsWith('http')
  ? API_BASE.replace(/\/api$/, '')
  : '';

export function resolveApiPath(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/api')) return `${API_ORIGIN}${path}`;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getStoredToken() {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem('ma_auth_token') || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem('ma_auth_token', token);
    else localStorage.removeItem('ma_auth_token');
  } catch {
    // ignore storage failures
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
    body:
      options.body && !isFormData && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function fetchProtectedPdfBytes(streamPath, readerToken) {
  const token = getStoredToken();
  const response = await fetch(resolveApiPath(streamPath), {
    method: 'GET',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'X-Reader-Token': readerToken,
    },
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) {
    let message = 'Unable to load protected journal PDF.';
    try {
      const json = await response.json();
      if (json?.error) message = json.error;
    } catch {
      // ignore
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }
  return response.arrayBuffer();
}

export const API_URL = API_BASE;
