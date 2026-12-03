import { request } from './client.js';

export const searchPrivacyClients = (q) => request(`/privacy/clients?q=${encodeURIComponent(q)}`);

export const forgetClient = (id) => request(`/privacy/clients/${id}/forget`, { method: 'POST' });

export const banClient = (id, data) => request(`/privacy/clients/${id}/ban`, { method: 'POST', body: data });

export const unbanClient = (id) => request(`/privacy/clients/${id}/unban`, { method: 'POST' });

export const decryptClient = (id) => request(`/privacy/clients/${id}/decrypt`, { method: 'POST' });

export const resetPrivacyClientPassword = (id) =>
  request(`/privacy/clients/${id}/reset-password`, { method: 'POST' });
