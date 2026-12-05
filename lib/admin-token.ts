import { createHmac, randomBytes, timingSafeEqual } from "crypto";

export const ADMIN_SESSION_COOKIE = "bloom_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

interface AdminSessionPayload {
  email: string;
  exp: number;
}

const globalForAuth = globalThis as typeof globalThis & {
  __bloomEphemeralSessionSecret?: string;
};

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }

  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceRole && serviceRole.length >= 16) {
    return createHmac("sha256", serviceRole)
      .update("bloom-admin-session-key-v1")
      .digest("hex");
  }

  if (!globalForAuth.__bloomEphemeralSessionSecret) {
    globalForAuth.__bloomEphemeralSessionSecret = randomBytes(32).toString("hex");
  }
  return globalForAuth.__bloomEphemeralSessionSecret;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createAdminSessionToken(email: string): {
  token: string;
  maxAge: number;
} {
  const payload: AdminSessionPayload = {
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encodedPayload);
  return {
    token: `${encodedPayload}.${signature}`,
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function verifyAdminSessionToken(
  token: string | undefined
): { email: string } | null {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = signPayload(encodedPayload);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as AdminSessionPayload;

    if (
      !decoded ||
      typeof decoded.email !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return { email: decoded.email };
  } catch {
    return null;
  }
}

export function isAllowedAdminUser(
  email: string,
  appMetadata?: Record<string, unknown>
): boolean {
  const normalizedEmail = email.trim().toLowerCase();

  if (appMetadata?.role === "admin") {
    return true;
  }

  const allowlistRaw = process.env.ADMIN_EMAILS || "";
  const allowlist = allowlistRaw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowlist.length > 0) {
    return allowlist.includes(normalizedEmail);
  }

  return false;
}

export function verifyFallbackAdminCredentials(
  email: string,
  password: string
): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!configuredEmail || !configuredPassword) {
    return false;
  }

  const inputEmail = email.trim().toLowerCase();
  const emailBuf = Buffer.from(inputEmail, "utf8");
  const expectedEmailBuf = Buffer.from(configuredEmail, "utf8");
  if (emailBuf.length !== expectedEmailBuf.length) return false;
  if (!timingSafeEqual(emailBuf, expectedEmailBuf)) return false;

  const passBuf = Buffer.from(password, "utf8");
  const expectedPassBuf = Buffer.from(configuredPassword, "utf8");
  if (passBuf.length !== expectedPassBuf.length) return false;
  return timingSafeEqual(passBuf, expectedPassBuf);
}

export function getAdminCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
