import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "gg_admin_session";
const COOKIE_PATH = "/admin";
const MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

/**
 * Signing key for session cookies. ADMIN_SESSION_SECRET (a long random
 * string) is preferred; without it the key falls back to the password. The
 * password is always mixed in, so changing it signs every session out.
 */
function signingKey() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return `${process.env.ADMIN_SESSION_SECRET ?? ""}:${password}`;
}

function sign(issuedAt: string, key: string) {
  return createHmac("sha256", key).update(`gg-admin-session:${issuedAt}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const hash = (v: string) => createHash("sha256").update(v).digest("hex");
  return safeEqual(hash(input), hash(expected));
}

export async function createSession() {
  const key = signingKey();
  if (!key) throw new Error("ADMIN_PASSWORD is not configured.");
  const issuedAt = String(Date.now());
  const store = await cookies();
  store.set(COOKIE_NAME, `${issuedAt}.${sign(issuedAt, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: COOKIE_PATH,
    maxAge: MAX_AGE_SEC,
  });
}

export async function destroySession() {
  const store = await cookies();
  // Must match the path the cookie was set with, or the browser keeps it.
  store.delete({ name: COOKIE_NAME, path: COOKIE_PATH });
}

export async function isAuthenticated() {
  const key = signingKey();
  if (!key) return false;
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [issuedAt, mac] = value.split(".");
  if (!issuedAt || !mac || !/^\d+$/.test(issuedAt)) return false;
  // Expiry is enforced here, not only by the cookie's Max-Age.
  const age = Date.now() - Number(issuedAt);
  if (age < 0 || age > MAX_AGE_SEC * 1000) return false;
  return safeEqual(mac, sign(issuedAt, key));
}
