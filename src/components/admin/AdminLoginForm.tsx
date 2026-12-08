"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, KeyRound, Loader2, Lock, Mail, Sparkles } from "lucide-react";

interface AdminLoginFormProps {
  isSupabaseAuth: boolean;
  demoEmail?: string;
  demoPassword?: string;
}

export function AdminLoginForm({
  isSupabaseAuth,
  demoEmail,
  demoPassword,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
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
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Invalid login credentials.");
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
      setIsLoading(false);
    }
  }

  function fillDemo() {
    if (demoEmail) setEmail(demoEmail);
    if (demoPassword) setPassword(demoPassword);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 transition hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Royal Bawarchi Storefront
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white p-7 shadow-xl shadow-navy-950/5 ring-1 ring-black/6 sm:p-8">
          {/* Crest */}
          <div className="flex flex-col items-center text-center">
            <div className="relative h-20 w-20 overflow-hidden rounded-full ring-2 ring-gold-500/50 shadow-md">
              <Image
                src="/images/brand/logo.jpeg"
                alt="Royal Bawarchi Caterers"
                fill
                sizes="80px"
                className="object-cover"
                priority
              />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-navy-900">
              Kitchen Admin Portal
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              Manage weekly Tuesday/Friday tiffin menus, catering trays &amp;
              food photography.
            </p>
          </div>

          {/* Local Demo Helper Banner (hidden automatically once Supabase Auth env vars are configured) */}
          {!isSupabaseAuth && demoEmail && demoPassword && (
            <div className="mt-6 rounded-2xl border border-gold-500/30 bg-gold-100/70 p-3.5 text-xs text-navy-900">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-gold-600">
                  <Sparkles className="h-3.5 w-3.5" />
                  Local Preview Mode
                </span>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="rounded-full bg-navy-900 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-navy-800"
                >
                  Auto-Fill Demo Login
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-neutral-700">
                Email: <code className="font-semibold">{demoEmail}</code>
                <br />
                Password: <code className="font-semibold">{demoPassword}</code>
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-navy-900">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@royalbawarchi.com"
                  className="w-full rounded-xl border border-neutral-200 bg-cream-50/50 py-3 pr-4 pl-10 text-sm outline-none transition focus:border-navy-900 focus:bg-white focus:ring-2 focus:ring-navy-900/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-navy-900">
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-neutral-200 bg-cream-50/50 py-3 pr-4 pl-10 text-sm outline-none transition focus:border-navy-900 focus:bg-white focus:ring-2 focus:ring-navy-900/10"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 disabled:opacity-65"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing In…</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Sign In to Admin Dashboard</span>
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-neutral-400">
            {isSupabaseAuth
              ? "Secured by Supabase Email/Password Authentication"
              : "Add Supabase credentials in .env.local to switch to Supabase Cloud Auth"}
          </p>
        </div>
      </div>
    </div>
  );
}
