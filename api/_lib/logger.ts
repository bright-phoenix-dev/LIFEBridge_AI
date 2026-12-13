const KEY_PATTERN = /AIza[0-9A-Za-z_-]{20,}/g;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._-]+/gi;

/** Redacts API keys or auth tokens from any string before logging. */
export function redactSecrets(message: string): string {
  return message
    .replace(KEY_PATTERN, '[REDACTED_KEY]')
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]');
}

/** Safe structured server logger that never prints secrets or raw user media. */
export function logServerEvent(
  level: 'info' | 'warn' | 'error',
  event: string,
  meta: Record<string, string | number | boolean> = {},
): void {
  const safeMeta: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta)) {
    safeMeta[k] = typeof v === 'string' ? redactSecrets(v) : v;
  }
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event: redactSecrets(event),
    ...safeMeta,
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}
