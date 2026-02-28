/**
 * Client-side rate limiter: max 10 requests per minute per user.
 * For production, implement server-side rate limiting (e.g. Supabase Edge Functions).
 */

const MAX_REQUESTS = 10;
const WINDOW_MS = 60 * 1000; // 1 minute

const timestamps: number[] = [];

function prune(): void {
  const now = Date.now();
  while (timestamps.length && timestamps[0]! < now - WINDOW_MS) {
    timestamps.shift();
  }
}

export function checkRateLimit(): boolean {
  prune();
  return timestamps.length < MAX_REQUESTS;
}

export function recordRequest(): void {
  timestamps.push(Date.now());
}

export function rateLimitedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!checkRateLimit()) {
    return Promise.reject(new Error('Rate limit exceeded. Please wait a minute before trying again.'));
  }
  recordRequest();
  return fetch(input, init);
}
