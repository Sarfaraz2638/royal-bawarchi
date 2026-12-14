"use client";

import Image from "next/image";
import {
  ArrowDownRight,
  CalendarDays,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import type { PortalTab } from "./Navbar";

interface HeroSectionProps {
  weekLabel: string;
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
}

export function HeroSection({
  weekLabel,
  activeTab,
  onSelectTab,
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      {/* Background High-Res Feast + Charminar & Vijayawada Prakasam Barrage Terrace View */}
      <div className="absolute inset-0">
        <Image
          src="/images/heritage/hero-royal-heritage.jpg"
          alt="Royal Bawarchi Hyderabadi & Vijayawada Feast overlooking Charminar and Prakasam Barrage"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-80 scale-[1.01]"
        />
        {/* Balanced Dark Navy Scrim for Crisp Legibility on Both Mobile & Desktop */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/75 via-navy-950/82 to-navy-950/88" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/40" />
      </div>

      {/* Subtle Burnished Gold Top Edge Accent */}
      <div className="relative h-[2px] w-full bg-gradient-to-r from-gold-500/60 via-gold-400/20 to-transparent" />

      <div className="relative mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        {/* Always Side-by-Side (Phone & Desktop): Chef Stays Statically on the Left, Text Always on the Right */}
        <div className="flex flex-row items-center gap-3 sm:gap-6 md:gap-8 lg:gap-12">
          {/* Left: Framed Master Chef Portrait Card (Statically Left on Mobile & Desktop) */}
          <div className="w-[118px] shrink-0 sm:w-[200px] md:w-[265px] lg:w-[330px]">
            <div className="relative w-full">
              {/* Soft Warm Gold Glow */}
              <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-gold-500/35 via-amber-300/15 to-transparent blur-lg sm:-inset-2 sm:rounded-[2rem]" />

              {/* Double-Border Royal Gold Frame */}
              <div className="relative overflow-hidden rounded-2xl border border-gold-400/65 bg-navy-950/45 p-1 shadow-2xl backdrop-blur-xs sm:rounded-[1.75rem] sm:p-2">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-navy-900 sm:rounded-[1.35rem]">
                  <Image
                    src="/images/chef/master-chef-heritage.jpg"
                    alt="Master Chef & Founder of Royal Bawarchi"
                    fill
                    priority
                    sizes="(max-width: 640px) 120px, (max-width: 1024px) 265px, 340px"
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent sm:h-28" />

                  {/* Chef Title Badge — Sleek & Compact on Phone, Full on Tablet/Desktop */}
                  <div className="absolute inset-x-1 bottom-1 rounded-md border border-gold-400/35 bg-navy-950/85 px-1 py-0.5 text-center backdrop-blur-md sm:inset-x-3 sm:bottom-3 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-left">
                    <p className="truncate font-serif text-[7px] font-bold leading-tight tracking-tight text-white sm:text-sm sm:tracking-normal md:text-base">
                      Master Chef &amp; Founder
                    </p>
                    <p className="truncate text-[6.5px] font-semibold leading-tight tracking-wide text-gold-400 sm:mt-0.5 sm:text-[10px] md:text-[11px]">
                      Royal Bawarchi
                      <span className="hidden sm:inline"> • Nawabi Zaiqa</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Hero Title, Copy, Dynamic Week & CTAs Starting Directly Beside the Chef Picture */}
          <div className="min-w-0 flex-1">
            {/* Heritage Pill */}
            <div className="mb-2 flex flex-wrap items-center gap-1.5 sm:mb-4 sm:gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/40 bg-navy-900/80 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-gold-400 backdrop-blur-md sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs">
                <Sparkles className="h-2.5 w-2.5 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span>100% Halal • Authentic Nawabi Kitchen</span>
              </span>
            </div>

            <h1 className="font-serif text-[19px] font-bold leading-[1.14] tracking-tight text-white sm:text-3xl md:text-4xl lg:text-[3.35rem] lg:leading-[1.08]">
              Royal Hyderabadi{" "}
              <span className="bg-gradient-to-r from-gold-400 to-amber-200 bg-clip-text text-transparent">
                Tiffins &amp; Catering
              </span>
              , Crafted Fresh.
            </h1>

            <p className="mt-2 max-w-xl text-[11px] leading-snug text-neutral-200 sm:mt-4 sm:text-sm sm:leading-relaxed md:text-base">
              Enjoy 6 rotating chef-crafted curries delivered fresh every
              Tuesday &amp; Friday, or build a custom tray feast of Dum Biryani,
              Haleem, and royal banquet dishes for your next celebration.
            </p>

            {/* Uber Eats-style Merchant Metadata Strip */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-neutral-100 sm:mt-5 sm:gap-2.5 sm:text-xs md:text-sm">
              <button
                type="button"
                onClick={() => {
                  document
                    .getElementById("customer-reviews")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                aria-label="Jump to Customer Reviews"
                className="group inline-flex cursor-pointer items-center gap-1 rounded-full border border-gold-400/45 bg-white/14 px-2.5 py-0.5 backdrop-blur-sm transition hover:border-gold-400 hover:bg-gold-500/25 sm:gap-1.5 sm:px-3.5 sm:py-1.5"
              >
                <Star className="h-2.5 w-2.5 fill-gold-400 text-gold-400 transition-transform group-hover:scale-110 sm:h-3.5 sm:w-3.5" />
                <strong className="font-bold text-white">4.9</strong>
                <span className="text-neutral-200">(400+)</span>
                <span className="text-[9px] font-bold text-gold-300 sm:text-[11px]">
                  ↓
                </span>
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 backdrop-blur-sm sm:gap-1.5 sm:px-3 sm:py-1.5">
                <CalendarDays className="h-2.5 w-2.5 text-uber-500 sm:h-3.5 sm:w-3.5" />
                <span>Week of {weekLabel}</span>
              </span>
              <span className="hidden items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                <span>Tue &amp; Fri Fresh Drops</span>
              </span>
            </div>

            {/* Primary CTAs */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-6 sm:gap-3">
              <a
                href={
                  activeTab === "tiffin"
                    ? "#plan-configurator"
                    : "#portal-content"
                }
                onClick={() => onSelectTab("tiffin")}
                className="inline-flex items-center gap-1 rounded-full bg-uber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
              >
                <span>Configure Tiffin</span>
                <ArrowDownRight className="h-3 w-3 sm:h-4 sm:w-4" />
              </a>

              <button
                type="button"
                onClick={() => {
                  onSelectTab("catering");
                  document
                    .getElementById("portal-tabs")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-white/20 sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
              >
                <span>Catering Trays</span>
              </button>

              <a
                href="#kitchen-preparation"
                className="hidden items-center gap-2 rounded-full border border-gold-400/40 bg-navy-900/75 px-4 py-2.5 text-xs font-semibold text-gold-100 backdrop-blur-md transition hover:border-gold-400 hover:bg-navy-900 md:inline-flex"
              >
                <span>Preparation Videos ↓</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
