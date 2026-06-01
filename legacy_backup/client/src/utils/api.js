// client/src/utils/api.js
import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${BASE}/api`,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: false,
});

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
}

setAuthToken(localStorage.getItem('auth_token') || null);

function handleError(err) {
  if (err?.response?.data) return err.response.data;
  if (err?.message) return { message: err.message };
  return { message: 'Unknown error' };
}

export const projects = {
  list: async () => {
    try {
      const res = await api.get('/projects');
      const data = res.data;
      if (Array.isArray(data)) return data;
      if (Array.isArray(data.projects)) return data.projects;
      return [];
    } catch (err) { throw handleError(err); }
  },

  get: async (projectId) => {
    try {
      const res = await api.get(`/projects/${projectId}`);
      return res.data.project || res.data;
    } catch (err) { throw handleError(err); }
  },

  create: async (payload) => {
    try {
      const res = await api.post('/projects', payload);
      return res.data.project || res.data;
    } catch (err) { throw handleError(err); }
  },

  complete: async (projectId, payload) => {
    try {
      const res = await api.put(`/projects/${projectId}/complete`, payload);
      return res.data;
    } catch (err) { throw handleError(err); }
  }
};

export const proposals = {
  submit: async ({ projectId, bidAmount, resumeFile }) => {
    try {
      const form = new FormData();
      form.append('projectId', projectId);
      form.append('bidAmount', bidAmount);
      if (resumeFile) form.append('resume', resumeFile);

      const res = await axios.post(`${BASE}/api/proposals`, form, {
        headers: {
          Authorization: api.defaults.headers.common?.Authorization || '',
          'Content-Type': 'multipart/form-data'
        }
      });
      return res.data;
    } catch (err) { throw handleError(err); }
  },

  myProposals: async () => {
    try {
      const res = await api.get('/proposals/me');
      return res.data.proposals || res.data;
    } catch (err) { throw handleError(err); }
  },

  updateStatus: async (proposalId, action) => {
    try {
      const res = await api.put(`/proposals/${proposalId}/status`, { action });
      return res.data;
    } catch (err) { throw handleError(err); }
  }
};

export const auth = {
  register: async ({ username, email, password, role }) => {
    try {
      const res = await api.post('/auth/register', { username, email, password, role });
      if (res.data?.token) {
        localStorage.setItem('auth_token', res.data.token);
        setAuthToken(res.data.token);
      }
      if (res.data?.user) {
        const u = res.data.user;
        localStorage.setItem('user_role', u.role);
        localStorage.setItem('username', u.username);
        localStorage.setItem('user_id', u.id || u._id);
      }
      return res.data;
    } catch (err) { throw handleError(err); }
  },

  login: async ({ email, password }) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data?.token) {
        localStorage.setItem('auth_token', res.data.token);
        setAuthToken(res.data.token);
      }
      if (res.data?.user) {
        const u = res.data.user;
        localStorage.setItem('user_role', u.role);
        localStorage.setItem('username', u.username);
        localStorage.setItem('user_id', u.id || u._id);
      }
      return res.data;
    } catch (err) { throw handleError(err); }
  },

  me: async () => {
    try {
      const res = await api.get('/auth/me');
      return res.data;
    } catch (err) { throw handleError(err); }
  }
};

export default api;
