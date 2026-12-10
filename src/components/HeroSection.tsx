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
        {/* Balanced Dark Navy Scrim for Razor-Sharp Legibility on Right-Side Copy */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/75 via-navy-950/80 to-navy-950/85" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/40" />
      </div>

      {/* Subtle Burnished Gold Top Edge Accent */}
      <div className="relative h-[2px] w-full bg-gradient-to-r from-gold-500/60 via-gold-400/20 to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 lg:gap-12">
          {/* Left: Framed Master Chef Portrait Card */}
          <div className="flex justify-center md:col-span-5 md:justify-start lg:col-span-4">
            <div className="relative w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[340px]">
              {/* Soft Warm Gold Glow */}
              <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-gold-500/35 via-amber-300/15 to-transparent blur-xl" />

              {/* Double-Border Royal Gold Frame */}
              <div className="relative overflow-hidden rounded-[1.75rem] border border-gold-400/65 bg-navy-950/45 p-2 shadow-2xl backdrop-blur-xs">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1.35rem] bg-navy-900">
                  <Image
                    src="/images/chef/master-chef-heritage.jpg"
                    alt="Master Chef & Founder of Royal Bawarchi"
                    fill
                    priority
                    sizes="(max-width: 768px) 320px, 340px"
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />

                  {/* Chef Title Badge */}
                  <div className="absolute inset-x-3 bottom-3 rounded-xl border border-gold-400/40 bg-navy-950/85 px-4 py-2.5 backdrop-blur-md">
                    <p className="font-serif text-base font-bold text-white">
                      Master Chef &amp; Founder
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-gold-400">
                      Royal Bawarchi • Nawabi Zaiqa
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Hero Title, Copy, Metadata Strip & CTAs Starting Right Next to the Picture */}
          <div className="md:col-span-7 lg:col-span-8">
            {/* Heritage Pill */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-navy-900/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-gold-400 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                <span>100% Halal • Authentic Nawabi Kitchen</span>
              </span>
            </div>

            <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Royal Hyderabadi{" "}
              <span className="bg-gradient-to-r from-gold-400 to-amber-200 bg-clip-text text-transparent">
                Tiffins &amp; Catering
              </span>
              , Crafted Fresh.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
              Enjoy 6 rotating chef-crafted curries delivered fresh every
              Tuesday &amp; Friday, or build a custom tray feast of Dum Biryani,
              Haleem, and royal banquet dishes for your next celebration.
            </p>

            {/* Uber Eats-style Merchant Metadata Strip */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-medium text-neutral-100 sm:text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                <strong className="font-bold text-white">4.9</strong>
                <span className="text-neutral-300">(400+ families)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                <CalendarDays className="h-3.5 w-3.5 text-uber-500" />
                <span>Week of {weekLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                <span>Tue &amp; Fri Fresh Drops</span>
              </span>
            </div>

            {/* Primary CTAs + Meet Our Chef Chip */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={
                  activeTab === "tiffin"
                    ? "#plan-configurator"
                    : "#portal-content"
                }
                onClick={() => onSelectTab("tiffin")}
                className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600"
              >
                <span>Configure Tiffin Plan</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={() => {
                  onSelectTab("catering");
                  document
                    .getElementById("portal-tabs")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <span>Build Catering Trays</span>
              </button>

              <a
                href="#meet-the-chef"
                className="inline-flex items-center gap-2.5 rounded-full border border-gold-400/40 bg-navy-900/75 py-1.5 pr-4 pl-1.5 text-xs font-semibold text-gold-100 backdrop-blur-md transition hover:border-gold-400 hover:bg-navy-900"
              >
                <span className="relative h-8 w-8 overflow-hidden rounded-full ring-1 ring-gold-400/70">
                  <Image
                    src="/images/chef/master-chef-heritage.jpg"
                    alt="Meet the Royal Bawarchi Master Chef"
                    fill
                    sizes="32px"
                    className="object-cover object-top"
                  />
                </span>
                <span>Meet Our Chef ↓</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
