/**
 * Parses a backend UTC ISO-8601 timestamp into a `Date`.
 *
 * Laravel serializes `created_at`/`updated_at` via Carbon's `toISOString()`,
 * which emits **six** fractional-second digits (microseconds), e.g.
 * `"2026-11-21T11:30:19.000000Z"`. The ECMAScript Date Time String Format only
 * guarantees three (`"…sssZ"`); V8 is lenient, but Hermes (React Native) and
 * JSC reject the extra digits and return `NaN` / an Invalid Date. Truncate to
 * milliseconds first so every engine parses the value identically.
 */
export function parseIsoDate(value: string): Date {
  return new Date(value.replace(/\.(\d{3})\d+/, '.$1'));
}

/**
 * Compact relative timestamp for UI ("just now", "5m ago", "2h ago", …).
 * `now` is injectable for deterministic tests.
 */
export function relativeTime(value: string, now = Date.now()): string {
  const seconds = Math.max(
    0,
    Math.floor((now - parseIsoDate(value).getTime()) / 1000),
  );
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}
