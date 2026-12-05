/**
 * Shared security utilities for input validation, safe serialization, and rate limiting.
 */

const RATE_LIMIT_MAX_ENTRIES = 5000;
const rateLimitStore = new Map<string, number[]>();

/**
 * Safely serialize an object for embedding inside a `<script type="application/ld+json">` tag.
 * Escapes characters that could break out of the script context (`<`, `>`, `&`, U+2028, U+2029).
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Sliding-window in-memory rate limiter.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  if (rateLimitStore.size > RATE_LIMIT_MAX_ENTRIES) {
    for (const [k, timestamps] of rateLimitStore.entries()) {
      const recent = timestamps.filter((t) => t > windowStart);
      if (recent.length === 0) {
        rateLimitStore.delete(k);
      } else {
        rateLimitStore.set(k, recent);
      }
    }
  }

  const existing = rateLimitStore.get(key) ?? [];
  const recent = existing.filter((t) => t > windowStart);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(key, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitStore.set(key, recent);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Extract client IP from request headers for rate limiting.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_REGEX.test(email);
}

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  return input.trim().slice(0, maxLength);
}

/**
 * Validate that a product image URL is either a safe relative `/images/` path
 * or an `https://` URL (blocking `javascript:`, `data:image/svg+xml`, `http://`, etc.).
 */
export function isValidProductImageUrl(url: string): boolean {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  if (trimmed.startsWith("/images/")) {
    return !trimmed.includes("..") && !trimmed.includes("\\");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
