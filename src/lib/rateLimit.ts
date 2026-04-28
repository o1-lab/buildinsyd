// In-memory per-IP rate limiter. No external dependencies. Survives across
// requests in the same Node process and resets on cold-start. On serverless,
// each instance has its own counter — abuse has to hit many instances to
// bypass, which raises the cost meaningfully without needing Redis. If abuse
// outpaces this, drop in Cloudflare Turnstile on the submit form.

type Bucket = { stamps: number[] };

const SHORT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const LONG_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const SHORT_LIMIT = 5;
const LONG_LIMIT = 20;

const buckets = new Map<string, Bucket>();

export type RateLimitResult =
  | { ok: true }
  | { ok: false; reason: string; retryAfterSeconds: number };

export function rateLimit(ip: string): RateLimitResult {
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket) {
    bucket = { stamps: [] };
    buckets.set(ip, bucket);
  }

  // Drop anything older than the long window
  bucket.stamps = bucket.stamps.filter((t) => now - t < LONG_WINDOW_MS);

  const inShortWindow = bucket.stamps.filter(
    (t) => now - t < SHORT_WINDOW_MS,
  ).length;

  if (inShortWindow >= SHORT_LIMIT) {
    const oldestInShort = Math.min(
      ...bucket.stamps.filter((t) => now - t < SHORT_WINDOW_MS),
    );
    const retryAfter = Math.ceil(
      (SHORT_WINDOW_MS - (now - oldestInShort)) / 1000,
    );
    return {
      ok: false,
      reason: `Too many submissions in a short window. Please wait ~${Math.ceil(retryAfter / 60)} minutes and try again.`,
      retryAfterSeconds: retryAfter,
    };
  }

  if (bucket.stamps.length >= LONG_LIMIT) {
    const oldest = Math.min(...bucket.stamps);
    const retryAfter = Math.ceil((LONG_WINDOW_MS - (now - oldest)) / 1000);
    return {
      ok: false,
      reason:
        "You've hit the daily submission limit for this site. Try again tomorrow, or email a maintainer for help.",
      retryAfterSeconds: retryAfter,
    };
  }

  bucket.stamps.push(now);

  // Probabilistic GC so we don't grow an entry for every IP we ever saw.
  if (Math.random() < 0.01) {
    for (const [k, v] of buckets) {
      if (v.stamps.length === 0) buckets.delete(k);
    }
  }

  return { ok: true };
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const xri = req.headers.get("x-real-ip");
  if (xri) return xri.trim();
  // No proxy headers — fall through to a single shared bucket. Strict, but
  // safer than treating "unknown" as a unique identity per request.
  return "unknown";
}
