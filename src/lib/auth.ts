import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";

const DEMO_COOKIE_NAME = "rb_admin_session";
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
    email: process.env.LOCAL_ADMIN_EMAIL || "admin@royalbawarchi.com",
    password: process.env.LOCAL_ADMIN_PASSWORD || "RoyalBawarchi2026!",
  };
}

function signDemoToken(email: string, expiresAt: number): string {
  const payload = `${email}|${expiresAt}`;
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
    const [email, expiresStr, sig] = parts;
    const expiresAt = Number(expiresStr);
    if (!email || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return null;
    }
    const expectedSig = crypto
      .createHmac("sha256", getDemoSecret())
      .update(`${email}|${expiresAt}`)
      .digest("hex");
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return email;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user?.email) return null;
    return { email: data.user.email, mode: "supabase" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!token) return null;
  const email = verifyDemoToken(token);
  if (!email) return null;
  return { email, mode: "demo" };
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { ok: false, error: "Supabase client could not be initialized." };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error || !data.user?.email) {
      return {
        ok: false,
        error: error?.message || "Invalid email or password.",
      };
    }
    return { ok: true, session: { email: data.user.email, mode: "supabase" } };
  }

  const demo = getDemoAdminCredentials();
  if (
    normalizedEmail !== demo.email.toLowerCase() ||
    password !== demo.password
  ) {
    return {
      ok: false,
      error: "Invalid credentials. Check the demo admin email and password.",
    };
  }

  const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
  const token = signDemoToken(demo.email, expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return { ok: true, session: { email: demo.email, mode: "demo" } };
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
}
