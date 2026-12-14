"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChefHat, LayoutDashboard, LogOut, MessageCircle, Phone, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { PUBLIC_PHONE_DISPLAY, PUBLIC_TEL_HREF, WHATSAPP_NUMBER } from "@/lib/whatsapp";

export type PortalTab = "tiffin" | "catering";

interface NavbarProps {
  activeTab: PortalTab;
  onTabChange: (tab: PortalTab) => void;
  cateringTrayCount: number;
  onOpenCateringCart: () => void;
  isAdmin?: boolean;
  onSignOut?: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  cateringTrayCount,
  onOpenCateringCart,
  isAdmin = false,
  onSignOut,
}: NavbarProps) {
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
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Lockup */}
        <button
          type="button"
          onClick={() => {
            onTabChange("tiffin");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-gold-500/40 shadow-sm">
            <Image
              src="/images/brand/logo.jpeg"
              alt="Royal Bawarchi Caterers Logo"
              fill
              sizes="44px"
              className="object-cover"
              priority
            />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-navy-900 sm:text-xl">
              Royal Bawarchi
            </span>
            <span className="block text-[11px] font-semibold tracking-wider text-gold-600 uppercase">
              Nawabi Zaiqa • Halal Kitchen
            </span>
          </div>
        </button>

        {/* Desktop Quick Segmented Switcher (Uber Eats Style) */}
        <div
          className="hidden items-center rounded-full bg-cream-100 p-1 ring-1 ring-black/5 md:flex"
          role="tablist"
          aria-label="Service Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tiffin"}
            onClick={() => onTabChange("tiffin")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === "tiffin"
                ? "bg-navy-900 text-white shadow-sm"
                : "text-neutral-600 hover:text-navy-900"
            }`}
          >
            <UtensilsCrossed className="h-4 w-4" />
            Tiffin Services
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "catering"}
            onClick={() => onTabChange("catering")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === "catering"
                ? "bg-navy-900 text-white shadow-sm"
                : "text-neutral-600 hover:text-navy-900"
            }`}
          >
            <ChefHat className="h-4 w-4" />
            Catering
            {cateringTrayCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-uber-500 px-1.5 text-[11px] font-bold text-white">
                {cateringTrayCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {cateringTrayCount > 0 && (
            <button
              type="button"
              onClick={onOpenCateringCart}
              className="flex items-center gap-1.5 rounded-full bg-uber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-uber-600 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{cateringTrayCount}</span>
              <span className="hidden sm:inline">
                {cateringTrayCount === 1 ? "Tray" : "Trays"}
              </span>
            </button>
          )}

          <a
            href={PUBLIC_TEL_HREF}
            aria-label={`Call Royal Bawarchi at ${PUBLIC_PHONE_DISPLAY}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold text-navy-900 transition hover:border-gold-500 hover:text-gold-600 sm:px-3.5"
          >
            <Phone className="h-3.5 w-3.5 text-gold-600" />
            <span className="hidden lg:inline">{PUBLIC_PHONE_DISPLAY}</span>
            <span className="lg:hidden">Call</span>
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
                // Non-blocking telemetry
              }
            }}
            className="hidden items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 transition hover:border-uber-500 hover:text-uber-600 sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4 text-uber-500" />
            WhatsApp
          </a>

          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-2 text-xs font-bold text-gold-400 shadow-sm transition hover:bg-navy-800"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Admin Panel</span>
            </Link>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-cream-100 px-2.5 py-2 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:px-3"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
