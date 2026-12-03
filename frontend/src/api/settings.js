import { request } from './client.js';

export const getSettings = () => request('/settings');

export const updateSettings = (data) => request('/settings', { method: 'PUT', body: data });
