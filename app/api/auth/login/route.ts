import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAllowedAdminUser,
  verifyFallbackAdminCredentials,
} from "@/lib/admin-auth";
import { checkRateLimit, getClientIp, isValidEmail } from "@/lib/security";
import {
  getSupabaseAnonServer,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { email, password } = body as { email?: unknown; password?: unknown };
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !isValidEmail(email.trim()) ||
    password.length < 1 ||
    password.length > 256
  ) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 400 }
    );
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseServerConfigured) {
    const supabase = getSupabaseAnonServer();
    if (!supabase) {
      return NextResponse.json(
        { error: "Authentication service unavailable." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user || !data.user.email) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (
      !isAllowedAdminUser(
        data.user.email,
        data.user.app_metadata as Record<string, unknown> | undefined
      )
    ) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 403 }
      );
    }

    const { token, maxAge } = createAdminSessionToken(data.user.email);
    const response = NextResponse.json({
      authenticated: true,
      email: data.user.email,
    });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions(maxAge));
    return response;
  }

  // Fallback when Supabase is not configured: require explicit server env credentials
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "Admin authentication is not configured on the server." },
      { status: 503 }
    );
  }

  if (!verifyFallbackAdminCredentials(normalizedEmail, password)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const { token, maxAge } = createAdminSessionToken(normalizedEmail);
  const response = NextResponse.json({
    authenticated: true,
    email: normalizedEmail,
  });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions(maxAge));
  return response;
}
