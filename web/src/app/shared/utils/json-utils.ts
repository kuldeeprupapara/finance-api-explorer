const SENSITIVE_KEY_PATTERN = /crumb|cookie|token|secret|password|authorization/i;

/** Deep-clones a value, replacing any key that looks sensitive with a redacted marker. */
export function redactSensitive(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactSensitive);
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key) ? '••••••••' : redactSensitive(val);
    }
    return result;
  }
  return value;
}

/** True if any key or string value in the tree contains the (case-insensitive) search term. */
export function jsonContains(value: unknown, term: string): boolean {
  if (!term) {
    return true;
  }
  const needle = term.toLowerCase();
  const stack: unknown[] = [value];
  while (stack.length) {
    const current = stack.pop();
    if (current === null || current === undefined) {
      continue;
    }
    if (Array.isArray(current)) {
      stack.push(...current);
    } else if (typeof current === 'object') {
      for (const [key, val] of Object.entries(current as Record<string, unknown>)) {
        if (key.toLowerCase().includes(needle)) {
          return true;
        }
        stack.push(val);
      }
    } else if (String(current).toLowerCase().includes(needle)) {
      return true;
    }
  }
  return false;
}
