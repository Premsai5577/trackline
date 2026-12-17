const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'trackline_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (options.raw) {
    if (!response.ok) {
      throw new Error('Request failed. Please try again.');
    }
    return response;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = payload?.details || null;
    throw error;
  }

  return payload?.data ?? payload;
}

export const authApi = {
  register: (body) => request('/api/auth/register', { method: 'POST', body }),
  login: (body) => request('/api/auth/login', { method: 'POST', body }),
  demoLogin: () => request('/api/auth/demo', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  updateProfile: (body) => request('/api/auth/profile', { method: 'PATCH', body }),
};

export const applicationsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        qs.set(key, String(value));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/applications${suffix}`);
  },
  analytics: () => request('/api/applications/analytics'),
  getById: (id) => request(`/api/applications/${id}`),
  create: (body) => request('/api/applications', { method: 'POST', body }),
  update: (id, body) => request(`/api/applications/${id}`, { method: 'PUT', body }),
  updateStatus: (id, status) =>
    request(`/api/applications/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => request(`/api/applications/${id}`, { method: 'DELETE' }),
  addInterview: (id, body) =>
    request(`/api/applications/${id}/interviews`, { method: 'POST', body }),
  updateInterview: (id, roundId, body) =>
    request(`/api/applications/${id}/interviews/${roundId}`, { method: 'PATCH', body }),
  deleteInterview: (id, roundId) =>
    request(`/api/applications/${id}/interviews/${roundId}`, { method: 'DELETE' }),
  exportCsv: async (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        qs.set(key, String(value));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await request(`/api/applications/export/csv${suffix}`, { raw: true });
    return res.blob();
  },
};
