"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, MessageCircle, Phone } from "lucide-react";
import {
  PUBLIC_PHONE_DISPLAY,
  PUBLIC_TEL_HREF,
  WHATSAPP_NUMBER,
} from "@/lib/whatsapp";

export function Footer({
  isAdmin = false,
  onSignOut,
}: {
  isAdmin?: boolean;
  onSignOut?: () => void;
}) {
  const router = useRouter();

  async function handleSignOut() {
    document.cookie = "rb_guest_access=; path=/; Max-Age=0; SameSite=Lax";
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    if (onSignOut) {
      onSignOut();
    }
    router.refresh();
  }
  return (
    <footer className="mt-16 border-t border-black/5 bg-navy-950 text-neutral-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <div className="relative h-14 w-14 overflow-hidden rounded-full ring-2 ring-gold-500/50">
              <Image
                src="/images/brand/logo.jpeg"
                alt="Royal Bawarchi Caterers"
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-white">
                Royal Bawarchi Caterers
              </h3>
              <p className="text-xs font-semibold tracking-wider text-gold-400 uppercase">
                Nawabi Zaiqa • Tiffin Services &amp; Event Catering
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                100% Halal • Fresh Tuesday &amp; Friday Tiffin Deliveries
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={PUBLIC_TEL_HREF}
              className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-gold-500/15 px-4 py-2.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-white"
            >
              <Phone className="h-4 w-4" />
              <span>Call {PUBLIC_PHONE_DISPLAY}</span>
            </a>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                try {
                  navigator.sendBeacon?.(
                    "/api/notify/whatsapp-event",
                    new Blob([JSON.stringify({ event: "direct_whatsapp" })], {
                      type: "application/json",
                    })
                  );
                } catch {
                  // Non-blocking
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-uber-600"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Chat on WhatsApp ({PUBLIC_PHONE_DISPLAY})</span>
            </a>
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/10 px-4 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-white/20"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Admin Dashboard</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-neutral-200 transition hover:border-red-400/50 hover:bg-red-500/20 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 text-xs text-neutral-400 flex flex-col justify-between gap-2 sm:flex-row">
          <p>© {new Date().getFullYear()} Royal Bawarchi Caterers. All rights reserved.</p>
          <p>Interac e-Transfer Tiffin Plans • Direct WhatsApp Catering Quotes</p>
        </div>
      </div>
    </footer>
  );
}
