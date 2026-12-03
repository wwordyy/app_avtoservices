import { request } from './client.js';

export const getBays = () => request('/bays');

export const createBay = (data) => request('/bays', { method: 'POST', body: data });

export const updateBay = (id, data) => request(`/bays/${id}`, { method: 'PUT', body: data });

export const deleteBay = (id) => request(`/bays/${id}`, { method: 'DELETE' });
