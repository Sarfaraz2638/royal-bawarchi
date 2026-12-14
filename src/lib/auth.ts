import crypto from "crypto";
import { cookies } from "next/headers";

const DEMO_COOKIE_NAME = "rb_admin_session";
export const GUEST_COOKIE_NAME = "rb_guest_access";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  email: string;
  mode: "supabase" | "demo";
}

function getSessionSecret(): string {
  return (
    process.env.LOCAL_SESSION_SECRET ||
    "royal-bawarchi-admin-session-secret-2026"
  );
}

/**
 * Exclusive Admin Credentials — ONLY this configured Admin ID & Password can
 * sign in to Admin. Any other ID/password is rejected (customers use Guest).
 */
export function getExclusiveAdminCredentials(): {
  email: string;
  password: string;
} | null {
  const email = (
    process.env.ADMIN_LOGIN_ID ||
    process.env.LOCAL_ADMIN_EMAIL ||
    ""
  ).trim();
  const password =
    process.env.ADMIN_LOGIN_PASSWORD || process.env.LOCAL_ADMIN_PASSWORD || "";

  if (!email || !password) return null;
  return { email, password };
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(identifier: string, expiresAt: number): string {
  const payload = `${identifier}|${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

function verifyAdminToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 3) return null;
    const [identifier, expiresStr, sig] = parts;
    const expiresAt = Number(expiresStr);
    if (!identifier || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return null;
    }
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(`${identifier}|${expiresAt}`)
      .digest("hex");
    if (!timingSafeCompare(sig, expectedSig)) return null;

    // Double-check the token still matches the exclusive configured Admin ID
    const exclusive = getExclusiveAdminCredentials();
    if (
      exclusive &&
      identifier.toLowerCase() !== exclusive.email.toLowerCase()
    ) {
      return null;
    }
    return identifier;
  } catch {
    return null;
  }
}

export async function isGuestAccessGranted(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(GUEST_COOKIE_NAME)?.value === "1";
}

export async function grantGuestAccess(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(GUEST_COOKIE_NAME, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!token) return null;
  const identifier = verifyAdminToken(token);
  if (!identifier) return null;
  return { email: identifier, mode: "demo" };
}

export async function signInAdmin(
  identifier: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const normalizedId = identifier.trim().toLowerCase();
  const exclusive = getExclusiveAdminCredentials();

  if (!exclusive) {
    return {
      ok: false,
      error: "Admin access is not configured on this server.",
    };
  }

  const idMatches = normalizedId === exclusive.email.toLowerCase();
  const passwordMatches = timingSafeCompare(password, exclusive.password);

  if (!idMatches || !passwordMatches) {
    return {
      ok: false,
      error:
        "Invalid Admin email or password. Only authorized admin credentials are accepted — customers should tap Login as a Guest.",
    };
  }

  const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
  const token = signAdminToken(exclusive.email, expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  cookieStore.set(GUEST_COOKIE_NAME, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return { ok: true, session: { email: exclusive.email, mode: "demo" } };
}

export async function signOutAdmin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
  cookieStore.delete(GUEST_COOKIE_NAME);
}
