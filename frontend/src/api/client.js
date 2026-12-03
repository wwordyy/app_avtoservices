export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Сервер недоступен, попробуйте позже');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (
    response.status === 403 &&
    path !== '/auth/staff/login' &&
    path !== '/auth/login' &&
    path !== '/auth/forgot-password' &&
    String(data?.message ?? '').startsWith('Учётная запись заблокирована')
  ) {
    const clientArea = window.location.pathname.startsWith('/client') || window.location.pathname === '/login';
    window.location.replace(clientArea ? '/login' : '/staff/login');
  }
  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? 'Ошибка сервера', data?.errors ?? []);
  }
  return data;
}

// [{ field, message }] → { field: message }
export function toFieldErrors(errors) {
  return Object.fromEntries(errors.map((e) => [e.field, e.message]));
}
