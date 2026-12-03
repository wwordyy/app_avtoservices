import { request } from './client.js';

export const getServices = () => request('/services');

export const createService = (data) => request('/services', { method: 'POST', body: data });

export const updateService = (id, data) => request(`/services/${id}`, { method: 'PUT', body: data });

export const deleteService = (id) => request(`/services/${id}`, { method: 'DELETE' });
