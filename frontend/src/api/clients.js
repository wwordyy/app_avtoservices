import { request } from './client.js';

export const getClients = (q) => request(`/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`);

export const getClient = (id) => request(`/clients/${id}`);

export const createClient = (data) => request('/clients', { method: 'POST', body: data });

export const updateClient = (id, data) => request(`/clients/${id}`, { method: 'PUT', body: data });

export const resetClientPassword = (id) => request(`/clients/${id}/reset-password`, { method: 'POST' });
