"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  User,
  UtensilsCrossed,
} from "lucide-react";

interface AccessGateScreenProps {
  onContinueAsGuest: () => void;
}

export function AccessGateScreen({ onContinueAsGuest }: AccessGateScreenProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isEnteringGuest, setIsEnteringGuest] = useState(false);

  async function handleAdminSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSigningIn(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(
          data.error ||
            "Invalid ID or password. Customers can tap Continue as Guest below."
        );
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
      setIsSigningIn(false);
    }
  }

  async function handleGuestEntry() {
    setIsEnteringGuest(true);
    try {
      document.cookie = "rb_guest_access=1; path=/; SameSite=Lax";
      await fetch("/api/auth/guest", { method: "POST" }).catch(() => {});
    } finally {
      onContinueAsGuest();
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy-950 px-4 py-10 text-white">
      {/* Luxury Heritage Feast Backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src="/images/heritage/hero-royal-heritage.jpg"
          alt="Royal Bawarchi Nawabi Kitchen"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-35 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/85 via-navy-950/80 to-navy-950/95" />
        <div className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-gold-500/15 blur-3xl" />
      </div>

      {/* Main Centered Royal Card */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-[2rem] border border-gold-400/35 bg-navy-950/85 shadow-2xl shadow-black/50 backdrop-blur-xl">
        {/* Top Burnished Gold Hairline */}
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-gold-400 to-transparent" />

        <div className="p-6 sm:p-8">
          {/* Brand Crest & Welcome */}
          <div className="flex flex-col items-center text-center">
            <div className="relative h-20 w-20 overflow-hidden rounded-full shadow-lg ring-2 ring-gold-400/70">
              <Image
                src="/images/brand/logo.jpeg"
                alt="Royal Bawarchi Caterers"
                fill
                sizes="80px"
                priority
                className="object-cover"
              />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-500/15 px-3 py-1 text-[10px] font-bold tracking-wider text-gold-400 uppercase">
              <Sparkles className="h-3 w-3" />
              <span>100% Halal • Nawabi Zaiqa</span>
            </span>

            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-white">
              Royal Bawarchi
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-neutral-300">
              Authentic Hyderabadi Tiffin Service &amp; Royal Event Catering
            </p>
          </div>

          {/* Primary Customer Entry: Continue as Guest */}
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGuestEntry}
              disabled={isEnteringGuest}
              className="group flex w-full items-center justify-between gap-3 rounded-2xl bg-uber-500 px-5 py-4 text-left text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:opacity-70"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <UtensilsCrossed className="h-5 w-5" />
                </span>
                <div>
                  <span className="block text-sm font-extrabold">
                    {isEnteringGuest ? "Opening Menu…" : "Login as a Guest"}
                  </span>
                  <span className="block text-[11px] font-medium text-emerald-50/90">
                    Browse weekly menus, tiffins &amp; catering trays
                  </span>
                </div>
              </div>
              {isEnteringGuest ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
              ) : (
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>
          </div>

          {/* Clean Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/12" />
            <span className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
              Or Sign In with ID
            </span>
            <div className="h-px flex-1 bg-white/12" />
          </div>

          {/* Admin / Staff Sign In Form */}
          <form onSubmit={handleAdminSignIn} className="space-y-3.5">
            <div>
              <label
                htmlFor="gate-login-id"
                className="mb-1.5 block text-xs font-semibold text-neutral-200"
              >
                User ID
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="gate-login-id"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your ID"
                  className="w-full rounded-xl border border-white/15 bg-white/8 py-3 pr-4 pl-10 text-sm text-white placeholder:text-neutral-400 outline-none transition focus:border-gold-400 focus:bg-white/12"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="gate-login-password"
                className="mb-1.5 block text-xs font-semibold text-neutral-200"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="gate-login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-white/15 bg-white/8 py-3 pr-4 pl-10 text-sm text-white placeholder:text-neutral-400 outline-none transition focus:border-gold-400 focus:bg-white/12"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSigningIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold-400/50 bg-gold-500/20 px-5 py-3 text-sm font-bold text-gold-300 transition hover:bg-gold-500 hover:text-white disabled:opacity-60"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing In…</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-center text-[11px] text-neutral-400">
        © {new Date().getFullYear()} Royal Bawarchi Caterers • Fresh Tuesday &amp;
        Friday Drops
      </p>
    </div>
  );
}
