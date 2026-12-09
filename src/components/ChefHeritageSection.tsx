"use client";

import Image from "next/image";
import { Award, Flame, MapPin, ShieldCheck, Sparkles } from "lucide-react";

export function ChefHeritageSection() {
  return (
    <section
      id="meet-the-chef"
      aria-labelledby="chef-heritage-heading"
      className="scroll-mt-24 pt-12"
    >
      <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 text-white shadow-2xl shadow-navy-950/20 ring-1 ring-gold-500/25">
        {/* Vijayawada Prakasam Barrage + Hyderabad Charminar Dusk Panorama Background */}
        <div className="absolute inset-0">
          <Image
            src="/images/heritage/vijayawada-hyderabad-skyline.jpg"
            alt="Vijayawada Prakasam Barrage bridge over the Krishna River and Hyderabad Charminar at twilight"
            fill
            sizes="100vw"
            className="object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950/92 via-navy-950/78 to-navy-950/72" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/30 to-navy-950/60" />
        </div>

        {/* Subtle Gold Architectural Top Hairline */}
        <div className="relative h-1 w-full bg-gradient-to-r from-transparent via-gold-400/80 to-transparent" />

        <div className="relative mx-auto px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Master Chef Studio Portrait + Landmark Strip */}
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="relative w-full max-w-[340px]">
                {/* Soft Gold Outer Glow */}
                <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-gold-600/35 via-gold-400/20 to-navy-700/30 blur-xl" />

                {/* Double-Border Royal Portrait Frame */}
                <div className="relative overflow-hidden rounded-[1.75rem] border border-gold-400/50 bg-navy-900/80 p-2 shadow-2xl backdrop-blur-sm">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.35rem] bg-neutral-900">
                    <Image
                      src="/images/chef/master-chef.jpg"
                      alt="Master Chef & Founder of Royal Bawarchi"
                      fill
                      sizes="(max-width: 1024px) 340px, 360px"
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-950/95 via-navy-950/45 to-transparent" />

                    {/* Chef Credential Badge */}
                    <div className="absolute inset-x-3 bottom-3 rounded-xl border border-gold-400/35 bg-navy-950/85 px-3.5 py-2.5 backdrop-blur-md">
                      <p className="font-serif text-sm font-bold text-white">
                        Master Chef &amp; Founder
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-gold-400">
                        Royal Bawarchi • Nawabi Zaiqa
                      </p>
                    </div>
                  </div>
                </div>

                {/* Floating Landmarks Caption Pill */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-gold-100">
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-navy-900/80 px-3 py-1 backdrop-blur-sm">
                    <MapPin className="h-3 w-3 text-gold-400" />
                    Vijayawada Prakasam Barrage
                  </span>
                  <span className="text-gold-400">✦</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-navy-900/80 px-3 py-1 backdrop-blur-sm">
                    <MapPin className="h-3 w-3 text-gold-400" />
                    Hyderabad Charminar
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Heritage Narrative & Culinary Pillars */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/15 px-4 py-1.5 text-xs font-bold tracking-wider text-gold-400 uppercase backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Vijayawada ✦ Hyderabad ✦ Your Table</span>
              </div>

              <h2
                id="chef-heritage-heading"
                className="mt-4 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl lg:leading-[1.15]"
              >
                Two Culinary Capitals.{" "}
                <span className="text-gold-400">One Royal Kitchen.</span>
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-neutral-200 sm:text-base">
                Rooted in the vibrant spice craft of{" "}
                <strong className="text-white">Vijayawada</strong> by the
                Krishna River and perfected through the slow-cooked Nizami
                banquet traditions of{" "}
                <strong className="text-white">Hyderabad&apos;s Charminar</strong>,
                our Master Chef brings authentic heritage cooking to every
                weekly tiffin container and celebratory catering tray.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                Every masala is roasted and ground fresh in-house, every pot of
                Dum Biryani is sealed with care, and every Tuesday &amp; Friday
                menu is cooked in small batches — delivering the warmth of a
                royal family dawat straight to your doorstep.
              </p>

              {/* Culinary Heritage Cards */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/12 bg-white/8 p-3.5 backdrop-blur-md">
                  <Flame className="h-4 w-4 text-gold-400" />
                  <p className="mt-2 text-xs font-bold text-white">
                    Vijayawada Spice Craft
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                    Bold coastal-Andhra depth, roasted chilies &amp; fresh curry
                    leaf temperings.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/12 bg-white/8 p-3.5 backdrop-blur-md">
                  <Award className="h-4 w-4 text-gold-400" />
                  <p className="mt-2 text-xs font-bold text-white">
                    Charminar Dum Legacy
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                    Authentic Kachay Gosht Dum Biryani, 8-hour Haleem &amp;
                    Nawabi Marag.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/12 bg-white/8 p-3.5 backdrop-blur-md">
                  <ShieldCheck className="h-4 w-4 text-uber-500" />
                  <p className="mt-2 text-xs font-bold text-white">
                    100% Zabiha Halal
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                    Chef-inspected ingredients, pure desi ghee finishes &amp;
                    spotless kitchen standards.
                  </p>
                </div>
              </div>

              {/* Signature Dish Preview Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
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
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-navy-900/75 py-1 pr-3 pl-1 backdrop-blur-sm"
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
    </section>
  );
}
