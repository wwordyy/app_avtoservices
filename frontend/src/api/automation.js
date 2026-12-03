import { request } from './client.js';

export const ALERTS_REFRESH = 'avtopro-alerts';

export const getAutomationAlerts = () => request('/automation');

export const dismissAutomationAlert = (id) => request('/automation/dismiss', { method: 'POST', body: { id } });

export function refreshAutomationAlerts() {
  window.dispatchEvent(new Event(ALERTS_REFRESH));
}
