const SECRET_KEY = /password|token|authorization|cookie|secret|hash/i;

export function maskPhone(value) {
  const raw = String(value);
  const plus = raw.startsWith('+') ? '+' : '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6) return `${plus}****`;
  const visibleStart = Math.max(1, digits.length - 8);
  return `${plus}${digits.slice(0, visibleStart)}****${digits.slice(-4)}`;
}

export function maskEmail(value) {
  const [local, domain] = String(value).split('@');
  if (!domain) return '***';
  return `${local[0] || ''}***@${domain.toLowerCase()}`;
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function looksLikePhone(value) {
  return /^\+?\d[\d\s()-]{8,}$/.test(value);
}

export function maskValue(value) {
  if (value == null) return value;
  if (typeof value === 'string') {
    if (looksLikeEmail(value)) return maskEmail(value);
    if (looksLikePhone(value)) return maskPhone(value);
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (Array.isArray(value)) return value.map(maskValue);
  if (typeof value === 'object') {
    const out = {};
    for (const [key, nested] of Object.entries(value)) {
      if (SECRET_KEY.test(key)) continue;
      out[key] = maskValue(nested);
    }
    return out;
  }
  return String(value);
}
