import { request } from './client.js';

export const STOREKEEPER_ALERTS_REFRESH = 'avtopro-storekeeper-alerts';

export const getParts = () => request('/parts');

export const getShortage = () => request('/parts/shortage');

export function refreshStorekeeperAlerts() {
  window.dispatchEvent(new Event(STOREKEEPER_ALERTS_REFRESH));
}

export const createPart = (data) => request('/parts', { method: 'POST', body: data });

export const updatePart = (id, data) => request(`/parts/${id}`, { method: 'PUT', body: data });

export const deletePart = (id) => request(`/parts/${id}`, { method: 'DELETE' });
