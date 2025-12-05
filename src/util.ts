export function strcmp(a: string, b: string) {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

export function formatMs(ms: number) {
  if (ms < 0) return "??"; // in the future?

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  if (seconds > 0) return `${seconds}s`;
  return "<1s";
}

// impl of isSupersetOf because my nodejs doesn't have it yet
export function isSupersetOf<T>(a: Set<T>, b: Set<T>): boolean {
  for (const item of b)
    if (!a.has(item)) return false;

  return true;
}
