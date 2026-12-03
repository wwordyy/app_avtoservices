import { request } from './client.js';

export const getPurchases = () => request('/purchases');

export const createPurchase = (data) => request('/purchases', { method: 'POST', body: data });

export const receivePurchase = (id) => request(`/purchases/${id}/receive`, { method: 'POST' });

export const cancelPurchase = (id) => request(`/purchases/${id}/cancel`, { method: 'POST' });
