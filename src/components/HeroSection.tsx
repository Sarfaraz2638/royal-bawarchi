"use client";

import Image from "next/image";
import { ArrowDownRight, CalendarDays, ShieldCheck, Sparkles, Star } from "lucide-react";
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
      {/* Background High-Res Feast Image */}
      <div className="absolute inset-0">
        <Image
          src="/images/seed/hero-feast.jpg"
          alt="Royal Bawarchi Authentic Hyderabadi Nawabi Feast"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-70 scale-[1.01]"
        />
        {/* Cinematic Dark Gradient Scrim for Razor-Sharp Legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/80 to-navy-950/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/30" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          {/* Heritage Pill */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400/35 bg-navy-900/75 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-gold-400 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>100% Zabiha Halal • Hyderabadi Nawabi Kitchen</span>
          </div>

          <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
            Royal Hyderabadi{" "}
            <span className="text-gold-400">Tiffins &amp; Catering</span>,
            Crafted Fresh.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
            Enjoy 6 rotating chef-crafted Nawabi curries delivered every Tuesday
            &amp; Friday, or build a custom tray spread of Dum Biryani, Haleem,
            and royal banquet dishes for your next gathering.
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

          {/* Primary CTAs */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href={activeTab === "tiffin" ? "#plan-configurator" : "#portal-content"}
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
          </div>
        </div>
      </div>
    </section>
  );
}
