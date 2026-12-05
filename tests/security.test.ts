import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createAdminSessionToken,
  isAllowedAdminUser,
  verifyAdminSessionToken,
} from "../lib/admin-token.ts";
import {
  checkRateLimit,
  isValidEmail,
  isValidProductImageUrl,
  isValidUuid,
  safeJsonLd,
} from "../lib/security.ts";

describe("Security utilities", () => {
  it("escapes HTML/script-breaking characters in JSON-LD", () => {
    const payload = {
      name: '</script><script>alert("xss")</script>&test',
    };
    const serialized = safeJsonLd(payload);
    assert.equal(serialized.includes("<"), false);
    assert.equal(serialized.includes(">"), false);
    assert.equal(serialized.includes("&"), false);
    assert.ok(serialized.includes("\\u003c/script\\u003e"));
  });

  it("validates product image URLs against XSS and traversal", () => {
    assert.equal(
      isValidProductImageUrl("https://images.unsplash.com/photo-123"),
      true
    );
    assert.equal(isValidProductImageUrl("/images/NoImage.jpg"), true);

    assert.equal(isValidProductImageUrl("javascript:alert(1)"), false);
    assert.equal(
      isValidProductImageUrl("data:image/svg+xml,<svg onload=alert(1)>"),
      false
    );
    assert.equal(isValidProductImageUrl("http://insecure.example.com/a.jpg"), false);
    assert.equal(isValidProductImageUrl("/images/../../etc/passwd"), false);
  });

  it("validates UUIDs and emails", () => {
    assert.equal(
      isValidUuid("550e8400-e29b-41d4-a716-446655440000"),
      true
    );
    assert.equal(isValidUuid("not-a-uuid"), false);
    assert.equal(isValidEmail("customer@example.com"), true);
    assert.equal(isValidEmail("invalid-email"), false);
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-key-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    const blocked = checkRateLimit(key, 2, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);
  });
});

describe("Admin session & authorization", () => {
  it("creates and verifies signed admin session tokens and rejects tampering", () => {
    const { token } = createAdminSessionToken("admin@example.com");
    const verified = verifyAdminSessionToken(token);
    assert.deepEqual(verified, { email: "admin@example.com" });

    const [payload, sig] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ email: "attacker@example.com", exp: 9999999999 }),
      "utf8"
    ).toString("base64url");

    assert.equal(verifyAdminSessionToken(`${tamperedPayload}.${sig}`), null);
    assert.equal(verifyAdminSessionToken(`${payload}.invalidsig`), null);
    assert.equal(verifyAdminSessionToken(undefined), null);
  });

  it("fails closed for non-admin users", () => {
    const prev = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = "owner@denimhub.com";

    assert.equal(isAllowedAdminUser("owner@denimhub.com"), true);
    assert.equal(isAllowedAdminUser("OWNER@DENIMHUB.COM"), true);
    assert.equal(isAllowedAdminUser("random@attacker.com"), false);
    assert.equal(
      isAllowedAdminUser("staff@denimhub.com", { role: "admin" }),
      true
    );

    if (prev === undefined) {
      delete process.env.ADMIN_EMAILS;
    } else {
      process.env.ADMIN_EMAILS = prev;
    }
  });
});
