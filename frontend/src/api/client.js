// Single place where every HTTP request to the backend is made.
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let authToken = null;
let onUnauthorized = null;

export const setAuthToken = (token) => { authToken = token; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection and that the backend is running.', { code: 'NETWORK_ERROR' });
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }

  if (!res.ok) {
    const err = new ApiError(data?.message || `Request failed (${res.status}).`, { status: res.status, code: data?.code || 'HTTP_ERROR', details: data?.details || null });
    // Expired / invalid token on a protected request -> force logout
    if (res.status === 401 && auth && authToken && onUnauthorized) onUnauthorized(err);
    throw err;
  }
  return data;
}

export const authApi = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request('/auth/me'),
};

export const tasksApi = {
  list: () => request('/tasks'),
  create: (payload) => request('/tasks', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/tasks/${id}`, { method: 'PUT', body: payload }),
  setCompleted: (id, isCompleted) => request(`/tasks/${id}/complete`, { method: 'PATCH', body: { isCompleted } }),
  remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
};
