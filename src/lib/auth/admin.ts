import argon2 from "argon2";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { rateLimit, resetRateLimit } from "@/lib/auth/rate-limit";

const COOKIE_NAME = "retropressa_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function secretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  return secret ? new TextEncoder().encode(secret) : null;
}

export type AdminSession = JWTPayload & { role: "admin" };

export async function verifyAdminPassword(password: string, email = "global"): Promise<boolean> {
  const attempt = rateLimit(`admin-login:${email}`, { limit: 5, windowMs: 15 * 60_000 });
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!attempt.allowed || !hash || !adminEmail) return false;
  if (email.trim().toLowerCase() !== adminEmail) return false;
  try {
    const valid = await argon2.verify(hash, password);
    if (valid) resetRateLimit(`admin-login:${email}`);
    return valid;
  } catch {
    return false;
  }
}

export async function createSession(): Promise<string | null> {
  const key = secretKey();
  if (!key) return null;
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return token;
}

export async function verifySession(token?: string): Promise<AdminSession | null> {
  const key = secretKey();
  if (!key) return null;
  const value = token ?? (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, key, { algorithms: ["HS256"] });
    return payload.role === "admin" ? (payload as AdminSession) : null;
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export { COOKIE_NAME };
