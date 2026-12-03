import { request } from './client.js';

export const MASTER_ALERTS_REFRESH = 'avtopro-master-alerts';
export const CLIENT_ALERTS_REFRESH = 'avtopro-client-alerts';
export const MECHANIC_ALERTS_REFRESH = 'avtopro-mechanic-alerts';
export const ADMIN_ALERTS_REFRESH = 'avtopro-admin-alerts';

export const getWorkOrders = ({ status, open } = {}) => {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (open) params.set('open', '1');
  const query = params.toString();
  return request(`/work-orders${query ? `?${query}` : ''}`);
};

export const getWorkOrder = (id) => request(`/work-orders/${id}`);

export const getOverdueWorkOrders = () => request('/work-orders/overdue');

export const getClientNotices = () => request('/work-orders/notices');

export const getToStartWorkOrders = () => request('/work-orders/to-start');

export const getUnpaidWorkOrders = () => request('/work-orders/unpaid');

export const getAcceptOptions = () => request('/work-orders/accept-options');

export const createWorkOrder = (data) => request('/work-orders', { method: 'POST', body: data });

export const acceptWorkOrder = (id, data) => request(`/work-orders/${id}/accept`, { method: 'POST', body: data });

export const cancelWorkOrder = (id) => request(`/work-orders/${id}/cancel`, { method: 'POST' });

export const rescheduleWorkOrder = (id, data) =>
  request(`/work-orders/${id}/reschedule`, { method: 'POST', body: data });

export const addWorkOrderItem = (id, data) => request(`/work-orders/${id}/items`, { method: 'POST', body: data });

export const removeWorkOrderItem = (id, itemId) => request(`/work-orders/${id}/items/${itemId}`, { method: 'DELETE' });

export const sendWorkOrderApproval = (id) => request(`/work-orders/${id}/send-approval`, { method: 'POST' });

export const markWorkOrderReady = (id) => request(`/work-orders/${id}/ready`, { method: 'POST' });

export const payWorkOrder = (id, data) => request(`/work-orders/${id}/pay`, { method: 'POST', body: data });

export const closeWorkOrder = (id) => request(`/work-orders/${id}/close`, { method: 'POST' });

export const decideWorkOrder = (id, approved) =>
  request(`/work-orders/${id}/decide`, { method: 'POST', body: { approved } });

export function refreshMasterAlerts() {
  window.dispatchEvent(new Event(MASTER_ALERTS_REFRESH));
}

export function refreshClientAlerts() {
  window.dispatchEvent(new Event(CLIENT_ALERTS_REFRESH));
}

export function refreshMechanicAlerts() {
  window.dispatchEvent(new Event(MECHANIC_ALERTS_REFRESH));
}

export function refreshAdminAlerts() {
  window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH));
}
