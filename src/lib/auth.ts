import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";

const DEMO_COOKIE_NAME = "rb_admin_session";
export const GUEST_COOKIE_NAME = "rb_guest_access";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  email: string;
  mode: "supabase" | "demo";
}

function getDemoSecret(): string {
  return (
    process.env.LOCAL_SESSION_SECRET ||
    "royal-bawarchi-local-dev-session-secret-2026"
  );
}

export function getDemoAdminCredentials() {
  return {
    email:
      process.env.ADMIN_LOGIN_ID?.trim() ||
      process.env.LOCAL_ADMIN_EMAIL?.trim() ||
      "admin@royalbawarchi.com",
    password:
      process.env.ADMIN_LOGIN_PASSWORD ||
      process.env.LOCAL_ADMIN_PASSWORD ||
      "RoyalBawarchi2026!",
  };
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signDemoToken(identifier: string, expiresAt: number): string {
  const payload = `${identifier}|${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getDemoSecret())
    .update(payload)
    .digest("hex");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

function verifyDemoToken(token: string): string | null {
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
      .createHmac("sha256", getDemoSecret())
      .update(`${identifier}|${expiresAt}`)
      .digest("hex");
    if (!timingSafeCompare(sig, expectedSig)) return null;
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
  if (token) {
    const identifier = verifyDemoToken(token);
    if (identifier) {
      return { email: identifier, mode: "demo" };
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user?.email) return null;
    return { email: data.user.email, mode: "supabase" };
  }

  return null;
}

export async function signInAdmin(
  identifier: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const normalizedId = identifier.trim().toLowerCase();
  const configured = getDemoAdminCredentials();

  // Check configured Admin ID + Password first (works with username OR email)
  const idMatches = normalizedId === configured.email.toLowerCase();
  const passwordMatches = timingSafeCompare(password, configured.password);

  if (idMatches && passwordMatches) {
    const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
    const token = signDemoToken(configured.email, expiresAt);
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

    return { ok: true, session: { email: configured.email, mode: "demo" } };
  }

  // Fall back to Supabase Email/Password Auth if configured and input looks like an email
  if (isSupabaseConfigured() && normalizedId.includes("@")) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedId,
        password,
      });
      if (!error && data.user?.email) {
        const cookieStore = await cookies();
        cookieStore.set(GUEST_COOKIE_NAME, "1", {
          httpOnly: false,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
        });
        return {
          ok: true,
          session: { email: data.user.email, mode: "supabase" },
        };
      }
    }
  }

  return {
    ok: false,
    error: "Invalid ID or password. Customers can tap Continue as Guest.",
  };
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
  cookieStore.delete(GUEST_COOKIE_NAME);
}
