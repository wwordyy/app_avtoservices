import { request } from './client.js';

export const getCars = ({ q, clientId } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (clientId) params.set('clientId', clientId);
  const query = params.toString();
  return request(`/cars${query ? `?${query}` : ''}`);
};

export const getCar = (id) => request(`/cars/${id}`);

export const createCar = (data) => request('/cars', { method: 'POST', body: data });

export const updateCar = (id, data) => request(`/cars/${id}`, { method: 'PUT', body: data });

export const uploadCarPhoto = (id, file) => {
  const body = new FormData();
  body.append('photo', file);
  return request(`/cars/${id}/photo`, { method: 'POST', body });
};
