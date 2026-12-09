"use client";

import Image from "next/image";
import { Award, Flame, ShieldCheck, Sparkles } from "lucide-react";

export function ChefHeritageSection() {
  return (
    <section
      id="meet-the-chef"
      aria-labelledby="chef-heritage-heading"
      className="scroll-mt-24 pt-12"
    >
      <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 text-white shadow-2xl shadow-navy-950/20 ring-1 ring-gold-500/35">
        {/* Vibrant, Clearly Visible Dusk Panorama Background (Prakasam Barrage + Charminar) */}
        <div className="absolute inset-0">
          <Image
            src="/images/heritage/vijayawada-hyderabad-skyline.jpg"
            alt="Royal Bawarchi twilight skyline heritage backdrop"
            fill
            sizes="100vw"
            className="object-cover object-center"
          />
          {/* Subtle atmospheric vignette only — keeps both landmarks brightly visible */}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-950/25 to-navy-950/35" />
        </div>

        {/* Gold Architectural Top Hairline */}
        <div className="relative h-1 w-full bg-gradient-to-r from-transparent via-gold-400/90 to-transparent" />

        <div className="relative mx-auto px-5 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Master Chef Portrait with Prakasam Barrage & Charminar Backdrop */}
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="relative w-full max-w-[350px]">
                {/* Soft Warm Glow */}
                <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-gold-500/35 via-amber-300/15 to-transparent blur-xl" />

                {/* Clean Double-Border Gold Frame */}
                <div className="relative overflow-hidden rounded-[1.75rem] border border-gold-400/65 bg-navy-950/40 p-2 shadow-2xl backdrop-blur-xs">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1.35rem] bg-navy-900">
                    <Image
                      src="/images/chef/master-chef-heritage.jpg"
                      alt="Master Chef & Founder of Royal Bawarchi"
                      fill
                      sizes="(max-width: 1024px) 350px, 370px"
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />

                    {/* Clean Chef Title Badge */}
                    <div className="absolute inset-x-3 bottom-3 rounded-xl border border-gold-400/40 bg-navy-950/80 px-4 py-2.5 backdrop-blur-md">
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

            {/* Right: Frosted Glass Story Card (Keeps Background Landmarks Visible Around It) */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-white/15 bg-navy-950/65 p-6 shadow-2xl backdrop-blur-md sm:p-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/45 bg-gold-500/15 px-4 py-1.5 text-xs font-bold tracking-wider text-gold-400 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Meet Our Master Chef</span>
                </div>

                <h2
                  id="chef-heritage-heading"
                  className="mt-4 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl lg:leading-[1.15]"
                >
                  Crafted with Passion.{" "}
                  <span className="bg-gradient-to-r from-gold-400 to-amber-200 bg-clip-text text-transparent">
                    Served with Royal Tradition.
                  </span>
                </h2>

                <p className="mt-4 text-sm leading-relaxed text-neutral-100 sm:text-base">
                  Every dish from Royal Bawarchi is guided by decades of
                  authentic South Indian and royal Nawabi culinary mastery —
                  bringing together rich spice traditions, slow-cooked Dum
                  techniques, and the warmth of home-style hospitality.
                </p>

                <p className="mt-3 text-sm leading-relaxed text-neutral-200">
                  From freshly roasted whole masalas to small-batch Tuesday
                  &amp; Friday tiffin menus and grand celebratory catering
                  spreads, every container is prepared with uncompromising care
                  and flavor.
                </p>

                {/* Generic Culinary Pillars */}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/15 bg-navy-900/60 p-3.5">
                    <Flame className="h-4 w-4 text-gold-400" />
                    <p className="mt-2 text-xs font-bold text-white">
                      Hand-Roasted Spices
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                      Aromatic whole spices ground fresh in-house for bold,
                      authentic depth.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-navy-900/60 p-3.5">
                    <Award className="h-4 w-4 text-gold-400" />
                    <p className="mt-2 text-xs font-bold text-white">
                      Slow-Cooked Dum Craft
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                      Signature Dum Biryani, velvety 8-hour Haleem &amp; royal
                      curries.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-navy-900/60 p-3.5">
                    <ShieldCheck className="h-4 w-4 text-uber-500" />
                    <p className="mt-2 text-xs font-bold text-white">
                      100% Zabiha Halal
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                      Chef-selected ingredients, pure desi ghee finishes &amp;
                      spotless prep.
                    </p>
                  </div>
                </div>

                {/* Signature Dish Preview Strip */}
                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/15 pt-5">
                  <span className="text-[11px] font-bold tracking-wider text-gold-400 uppercase">
                    Chef&apos;s Signatures:
                  </span>
                  {[
                    {
                      label: "Dum Biryani",
                      src: "/images/seed/chicken-dum-biryani.jpg",
                    },
                    {
                      label: "Royal Haleem",
                      src: "/images/seed/chicken-haleem.jpg",
                    },
                    {
                      label: "Nawabi Marag",
                      src: "/images/seed/mutton-marag.jpg",
                    },
                  ].map((sig) => (
                    <div
                      key={sig.label}
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-navy-900/80 py-1 pr-3 pl-1"
                    >
                      <div className="relative h-6 w-6 overflow-hidden rounded-full">
                        <Image
                          src={sig.src}
                          alt={sig.label}
                          fill
                          sizes="24px"
                          className="object-cover"
                        />
                      </div>
                      <span className="text-xs font-semibold text-neutral-100">
                        {sig.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
