import { request } from './client.js';

export const getRoles = () => request('/roles');

export const createRole = (data) => request('/roles', { method: 'POST', body: data });

export const deleteRole = (id) => request(`/roles/${id}`, { method: 'DELETE' });

export const getUsers = () => request('/users');

export const createUser = (data) => request('/users', { method: 'POST', body: data });

export const updateUser = (id, data) => request(`/users/${id}`, { method: 'PUT', body: data });

export const deleteUser = (id) => request(`/users/${id}`, { method: 'DELETE' });

export const resetUserPassword = (id) => request(`/users/${id}/reset-password`, { method: 'POST' });

export const banUser = (id, data) => request(`/users/${id}/ban`, { method: 'POST', body: data });

export const unbanUser = (id) => request(`/users/${id}/unban`, { method: 'POST' });

export const decryptUser = (id) => request(`/users/${id}/decrypt`, { method: 'POST' });
