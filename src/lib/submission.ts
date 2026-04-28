import { NextResponse } from "next/server";
import { getClientIp, rateLimit } from "./rateLimit";

/**
 * Pre-flight checks shared by every public submission endpoint:
 * honeypot first, rate-limit second. Returns `null` if the request is clean,
 * or a ready-to-return `NextResponse` if it should be rejected (or silently
 * accepted in the case of a honeypot hit).
 */
export function preflight(
  req: Request,
  payload: { website?: string },
): NextResponse | null {
  if (payload.website && payload.website.trim().length > 0) {
    // Pretend success so bots don't learn the trap exists.
    return NextResponse.json(
      { prUrl: "https://example.com", prNumber: 0 },
      { status: 200 },
    );
  }

  const rl = rateLimit(getClientIp(req));
  if (!rl.ok) {
    return NextResponse.json(
      { error: rl.reason },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  return null;
}

export function formatCredit(name: string, contact: string): string {
  if (!name && !contact) return "";
  if (name && contact) return `${name} (${contact})`;
  return name || contact;
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}

export function firstLine(s: string): string {
  return s.split("\n").map((l) => l.trim()).find((l) => l.length > 0) ?? "";
}

/** A sender's email is only attached to the commit if it looks plausibly real. */
export function looksLikeEmail(s: string): boolean {
  return s.includes("@") && s.includes(".") && s.length <= 254;
}
