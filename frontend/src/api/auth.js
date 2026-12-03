import { request } from './client.js';

export const register = (data) => request('/auth/register', { method: 'POST', body: data });

export const loginClient = (data) => request('/auth/login', { method: 'POST', body: data });

export const forgotPassword = (data) => request('/auth/forgot-password', { method: 'POST', body: data });

export const loginStaff = (data) => request('/auth/staff/login', { method: 'POST', body: data });

export const logout = () => request('/auth/logout', { method: 'POST' });

export const getMe = () => request('/auth/me');

export const changePassword = (data) => request('/auth/password', { method: 'PUT', body: data });

export const updateTheme = (theme) => request('/auth/theme', { method: 'PUT', body: { theme } });
