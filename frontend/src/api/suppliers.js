import { request } from './client.js';

export const getSuppliers = () => request('/suppliers');

export const createSupplier = (data) => request('/suppliers', { method: 'POST', body: data });

export const updateSupplier = (id, data) => request(`/suppliers/${id}`, { method: 'PUT', body: data });

export const deleteSupplier = (id) => request(`/suppliers/${id}`, { method: 'DELETE' });
