function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => !key.startsWith('$') && !key.includes('.'))
      .map(([key, nested]) => [key, sanitize(nested)]));
  }
  return value;
}

export const sanitizeMongoInput = sanitize;

