import { request } from './client.js';

function queryString(filters) {
  const params = new URLSearchParams();
  if (filters.level) params.set('level', filters.level);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const getLogs = (filters) => request(`/logs${queryString(filters)}`);

export const exportLogs = (filters) => request(`/logs/export${queryString(filters)}`);
