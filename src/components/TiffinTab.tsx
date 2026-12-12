"use client";

import Image from "next/image";
import {
  Calendar,
  Clock,
  Flame,
  Leaf,
  MessageCircle,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import type { TiffinItem, TiffinWeek } from "@/lib/types";
import { buildHealthyMealsWhatsAppUrl } from "@/lib/whatsapp";
import { TiffinConfigurator } from "./TiffinConfigurator";

interface TiffinTabProps {
  week: TiffinWeek;
  tuesdayItems: TiffinItem[];
  fridayItems: TiffinItem[];
  stripeLiveMode: boolean;
}

function DishCard({ item, slotIndex }: { item: TiffinItem; slotIndex: number }) {
  const isLocalUpload =
    item.image_url.startsWith("/uploads/") ||
    item.image_url.startsWith("/api/uploads/");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Food Photography */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-100">
        <Image
          src={item.image_url}
          alt={item.name}
          fill
          unoptimized={isLocalUpload}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Most Popular Ribbon (Uber Eats / Flyer Heritage) */}
        {item.is_popular && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-md">
            <ThumbsUp className="h-3 w-3" />
            <span>Most Popular</span>
          </div>
        )}

        {/* Dietary Pill */}
        <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800 shadow-sm backdrop-blur-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              item.category === "veg" ? "bg-emerald-600" : "bg-red-600"
            }`}
          />
          <span>{item.category === "veg" ? "Veg" : "Non-Veg"}</span>
        </div>

        {/* Curry Slot Pill */}
        <div className="absolute bottom-2.5 left-3 rounded-full bg-navy-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          Curry {slotIndex + 1} of 3
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-base font-bold text-navy-900 leading-snug">
            {item.name}
          </h4>
        </div>

        <div className="mt-1.5 inline-flex w-fit items-center rounded-md bg-cream-100 px-2 py-0.5 text-xs font-semibold text-gold-600">
          {item.accompaniment}
        </div>

        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-neutral-600">
          {item.description}
        </p>
      </div>
    </article>
  );
}

export function TiffinTab({
  week,
  tuesdayItems,
  fridayItems,
  stripeLiveMode,
}: TiffinTabProps) {
  return (
    <div className="space-y-12">
      {/* Live Weekly Menu Header */}
      <section aria-labelledby="weekly-menu-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-uber-100 px-3 py-1 text-xs font-bold text-uber-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-uber-500" />
              <span>Live Weekly Menu • {week.week_label}</span>
            </div>
            <h2
              id="weekly-menu-heading"
              className="mt-2 font-serif text-xl font-bold text-navy-900 sm:text-3xl"
            >
              This Week&apos;s 6 Chef-Curated Curries
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-neutral-600">
              {week.announcement ||
                "Freshly prepared in small batches with hand-roasted Hyderabadi spices — 3 curries delivered Tuesday for weekdays, and 3 delivered Friday for the weekend."}
            </p>
          </div>

          <a
            href="#plan-configurator"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-navy-800 sm:text-sm"
          >
            Jump to Plan Builder ↓
          </a>
        </div>

        {/* Tuesday Split */}
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900 sm:text-lg">
                  {week.tuesday_label || "Tuesday Delivery • Weekdays"}
                </h3>
                <p className="text-xs text-neutral-500">
                  3 fresh curries + fresh Naan / Basmati Rice (Full Meal plan)
                </p>
              </div>
            </div>
            <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-navy-900 ring-1 ring-black/5">
              3 Weekday Curries
            </span>
          </div>

          {tuesdayItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tuesdayItems.map((item, idx) => (
                <DishCard key={item.id} item={item} slotIndex={idx} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
              Tuesday menu is being updated by our kitchen team. Check back shortly!
            </div>
          )}
        </div>

        {/* Friday Split */}
        <div className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-white">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900 sm:text-lg">
                  {week.friday_label || "Friday Delivery • Weekends"}
                </h3>
                <p className="text-xs text-neutral-500">
                  3 weekend special curries delivered fresh before Jummah / evening
                </p>
              </div>
            </div>
            <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-600 ring-1 ring-gold-500/20">
              3 Weekend Curries
            </span>
          </div>

          {fridayItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fridayItems.map((item, idx) => (
                <DishCard key={item.id} item={item} slotIndex={idx} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
              Friday menu is being updated by our kitchen team. Check back shortly!
            </div>
          )}
        </div>

        {/* Non-Veg Pro Callout Strip */}
        <div className="mt-7 flex flex-col items-start justify-between gap-3 rounded-2xl border border-gold-500/25 bg-gradient-to-r from-gold-100/80 via-cream-100 to-white px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-white">
              <Flame className="h-4 w-4" />
            </span>
            <p className="text-xs leading-relaxed text-navy-900 sm:text-sm">
              <strong>Prefer all 6 curries Non-Veg?</strong> Toggle{" "}
              <span className="font-bold text-gold-600">Non-Veg Pro</span> in
              the plan builder below (<strong>+$15/week</strong> or{" "}
              <strong>+$40/month</strong>) to swap vegetarian items for extra
              premium non-veg curries.
            </p>
          </div>
          <a
            href="#plan-configurator"
            className="shrink-0 text-xs font-bold text-navy-900 underline decoration-gold-500 underline-offset-4 hover:text-gold-600"
          >
            Add in Builder →
          </a>
        </div>
      </section>

      {/* Step-by-Step Plan Configurator */}
      <TiffinConfigurator
        weekLabel={week.week_label}
        stripeLiveMode={stripeLiveMode}
      />

      {/* Visually Distinct "Healthy Meals - Coming Soon" Card */}
      <section aria-label="Healthy Meals Coming Soon">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-950 to-navy-950 text-white shadow-lg">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="p-6 sm:p-10 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                <Leaf className="h-3.5 w-3.5" />
                <span>Healthy Meals — Coming Soon</span>
              </div>

              <h3 className="mt-4 font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Nawabi Flavor, Macro-Balanced for Everyday Fitness.
              </h3>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-100/85">
                We&apos;re crafting a brand-new lineup of high-protein Tandoori
                chicken bowls, quinoa &amp; lentil plates, and light olive-oil
                curries — calorie-labeled, zero seed oils, and bursting with
                authentic Royal Bawarchi spices.
              </p>

              <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-emerald-100">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
                  <Sparkles className="h-3 w-3 text-emerald-300" />
                  40g+ Protein Bowls
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
                  Calorie &amp; Macro Tracked
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
                  Low-Carb &amp; High-Fiber Options
                </span>
              </div>

              <div className="mt-6">
                <a
                  href={buildHealthyMealsWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    try {
                      navigator.sendBeacon?.(
                        "/api/notify/whatsapp-event",
                        new Blob(
                          [JSON.stringify({ event: "healthy_meals_waitlist" })],
                          { type: "application/json" }
                        )
                      );
                    } catch {
                      // Non-blocking
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-uber-600 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Notify Me When It Launches</span>
                </a>
              </div>
            </div>

            <div className="relative h-64 w-full sm:h-72 lg:col-span-5 lg:h-full lg:min-h-[320px]">
              <Image
                src="/images/seed/healthy-meals-preview.jpg"
                alt="Royal Bawarchi Healthy Meals Preview"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-emerald-950 lg:via-emerald-950/20 lg:to-transparent" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
