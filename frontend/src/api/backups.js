import { request } from './client.js';

export const getBackups = () => request('/backups');

export const updateBackupSettings = (data) => request('/backups/settings', { method: 'PUT', body: data });

export const createBackup = (data) => request('/backups', { method: 'POST', body: data });

export const downloadBackup = (id) => request(`/backups/${id}/file`);

export const getRestoreOptions = () => request('/restore');

export const runRestore = (data) => request('/restore', { method: 'POST', body: data });

export const getArchive = () => request('/archive');

export const updateArchiveSettings = (data) => request('/archive/settings', { method: 'PUT', body: data });

export const runArchive = (data) => request('/archive', { method: 'POST', body: data });

export const downloadArchive = (id) => request(`/archive/${id}/file`);

export const runIntegrity = () => request('/integrity');
