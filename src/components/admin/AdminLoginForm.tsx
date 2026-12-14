"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, KeyRound, Loader2, ShieldCheck, User } from "lucide-react";

interface AdminLoginFormProps {
  isSupabaseAuth: boolean;
}

export function AdminLoginForm({ isSupabaseAuth }: AdminLoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Invalid ID or password.");
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
      setIsLoading(false);
    }
  }

  async function handleContinueAsGuest() {
    document.cookie = "rb_guest_access=1; path=/; SameSite=Lax";
    await fetch("/api/auth/guest", { method: "POST" }).catch(() => {});
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 px-4 py-12 text-white">
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-[2rem] border border-gold-400/35 bg-navy-900/90 p-7 shadow-2xl sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative h-20 w-20 overflow-hidden rounded-full shadow-md ring-2 ring-gold-400/60">
              <Image
                src="/images/brand/logo.jpeg"
                alt="Royal Bawarchi Caterers"
                fill
                sizes="80px"
                className="object-cover"
                priority
              />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-white">
              Royal Bawarchi Sign In
            </h1>
            <p className="mt-1 text-xs text-neutral-300">
              Sign in with your ID &amp; password for kitchen management, or
              continue as a guest to browse menus.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-200">
                User ID
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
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
              <label className="mb-1.5 block text-xs font-bold text-neutral-200">
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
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
              disabled={isLoading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gold-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-gold-600 disabled:opacity-65"
            >
              {isLoading ? (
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

          <div className="mt-5 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleContinueAsGuest}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-uber-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-uber-600"
            >
              <span>Login as a Guest</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-5 text-center text-[11px] text-neutral-400">
            {isSupabaseAuth
              ? "Secured by Royal Bawarchi Authentication"
              : "Authorized Royal Bawarchi Management Access"}
          </p>
        </div>
      </div>
    </div>
  );
}
