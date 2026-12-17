interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const attempts = new Map<string, RateLimitEntry>();

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const LOGIN_MAX_ATTEMPTS = 5;
const MAX_ENTRIES = 5000;

function pruneExpiredEntries(now: number): void {
  if (attempts.size < MAX_ENTRIES) return;
  for (const [k, entry] of attempts.entries()) {
    if (now > entry.resetAt) {
      attempts.delete(k);
    }
  }
  // Jika masih penuh karena burst aktif, hapus entri paling lama
  if (attempts.size >= MAX_ENTRIES) {
    const excess = attempts.size - MAX_ENTRIES + 1;
    let removed = 0;
    for (const k of attempts.keys()) {
      attempts.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(
  bucket: string,
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const compositeKey = `${bucket}:${key}`;
  const entry = attempts.get(compositeKey);

  if (!entry || now > entry.resetAt) {
    pruneExpiredEntries(now);
    attempts.set(compositeKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(bucket: string, key: string): void {
  attempts.delete(`${bucket}:${key}`);
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  return checkRateLimit("login", key, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
}

export function resetLoginRateLimit(key: string): void {
  resetRateLimit("login", key);
}
