"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  Loader2,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  calculateTiffinPrice,
  DELIVERY_FEE_PRICING,
  NON_VEG_PRO_PRICING,
  PLAN_LABELS,
  SIZE_LABELS,
  TIFFIN_PRICING,
} from "@/lib/pricing";
import type {
  TiffinDuration,
  TiffinPlanType,
  TiffinSize,
} from "@/lib/types";
import { PUBLIC_PHONE_DISPLAY } from "@/lib/whatsapp";

interface TiffinConfiguratorProps {
  weekLabel: string;
  interacEmail: string;
}

export function TiffinConfigurator({
  weekLabel,
  interacEmail,
}: TiffinConfiguratorProps) {
  const [planType, setPlanType] = useState<TiffinPlanType>("full_meal");
  const [size, setSize] = useState<TiffinSize>("large");
  const [duration, setDuration] = useState<TiffinDuration>("weekly");
  const [nonVegPro, setNonVegPro] = useState<boolean>(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [interacReference, setInteracReference] = useState("");

  const [copiedField, setCopiedField] = useState<"email" | "amount" | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pricing = calculateTiffinPrice({
    planType,
    size,
    duration,
    nonVegPro,
  });

  async function copyToClipboard(text: string, field: "email" | "amount") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Fallback ignored cleanly
    }
  }

  async function handleInteracOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !customerEmail.trim() ||
      !deliveryAddress.trim()
    ) {
      setErrorMsg(
        "Please fill in your name, phone, email, and delivery address."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/tiffin/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planType,
          size,
          duration,
          nonVegPro,
          weekLabel,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          deliveryAddress: deliveryAddress.trim(),
          deliveryNotes: deliveryNotes.trim(),
          interacReference: interacReference.trim(),
        }),
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Unable to submit your tiffin order.");
      }

      window.location.href = data.url;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please retry."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="plan-configurator"
      className="scroll-mt-24 rounded-3xl border border-black/5 bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="mb-8 flex flex-col justify-between gap-3 border-b border-neutral-100 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold tracking-wide text-gold-600 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Step-by-Step Subscription Builder
          </span>
          <h2 className="mt-2.5 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            Configure Your Weekly or Monthly Tiffin
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            6 fresh curries every week — 3 delivered Tuesday (Weekdays) and 3
            delivered Friday (Weekends).
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl bg-cream-100 px-4 py-2.5 text-xs font-semibold text-navy-900">
          <Truck className="h-4 w-4 text-uber-600" />
          <span>Starting with: {weekLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Steps 1 to 4 */}
        <div className="space-y-8 lg:col-span-7">
          {/* Step 1: Plan Type */}
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                1
              </span>
              <h3 className="text-base font-bold text-navy-900">
                Choose Plan Type
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {(["full_meal", "curry_only"] as TiffinPlanType[]).map((type) => {
                const info = PLAN_LABELS[type];
                const isSelected = planType === type;
                const startingPrice = TIFFIN_PRICING[type].medium.weekly;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPlanType(type)}
                    className={`relative flex flex-col rounded-2xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? "border-navy-900 bg-navy-900/[0.03] shadow-sm"
                        : "border-neutral-200 bg-white hover:border-neutral-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-base font-bold text-navy-900">
                          {info.name}
                        </span>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {info.subtitle}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-navy-900 bg-navy-900 text-white"
                            : "border-neutral-300"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>

                    <ul className="mt-3.5 space-y-1.5 text-xs text-neutral-600">
                      {info.includes.map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-uber-600" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 border-t border-neutral-100 pt-3 text-xs font-semibold text-neutral-500">
                      From{" "}
                      <span className="text-sm font-bold text-navy-900">
                        ${startingPrice}/week
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Portion Size */}
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                2
              </span>
              <h3 className="text-base font-bold text-navy-900">
                Select Portion Size
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {(["large", "medium"] as TiffinSize[]).map((sz) => {
                const info = SIZE_LABELS[sz];
                const isSelected = size === sz;
                const wkPrice = TIFFIN_PRICING[planType][sz].weekly;
                const moPrice = TIFFIN_PRICING[planType][sz].monthly;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`relative rounded-2xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? "border-navy-900 bg-navy-900/[0.03] shadow-sm"
                        : "border-neutral-200 bg-white hover:border-neutral-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-navy-900">
                          {info.name}
                        </span>
                        {sz === "large" && (
                          <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-gold-600 uppercase">
                            Most Popular
                          </span>
                        )}
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-navy-900 bg-navy-900 text-white"
                            : "border-neutral-300"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-neutral-500">
                      {info.container} • {info.idealFor}
                    </p>
                    <div className="mt-3 flex items-baseline gap-2 text-xs text-neutral-600">
                      <span className="font-bold text-navy-900">
                        ${wkPrice}/wk
                      </span>
                      <span className="text-neutral-300">|</span>
                      <span className="font-bold text-uber-600">
                        ${moPrice}/mo
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Duration */}
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                3
              </span>
              <h3 className="text-base font-bold text-navy-900">
                Choose Billing Duration
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {(["weekly", "monthly"] as TiffinDuration[]).map((dur) => {
                const isSelected = duration === dur;
                const priceForDur = TIFFIN_PRICING[planType][size][dur];
                return (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setDuration(dur)}
                    className={`rounded-2xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? "border-navy-900 bg-navy-900/[0.03] shadow-sm"
                        : "border-neutral-200 bg-white hover:border-neutral-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-navy-900 capitalize">
                          {dur} Plan
                        </span>
                        {dur === "monthly" && pricing.monthlySavings > 0 && (
                          <span className="rounded-full bg-uber-100 px-2.5 py-0.5 text-[11px] font-bold text-uber-600">
                            Save ${pricing.monthlySavings}
                          </span>
                        )}
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-navy-900 bg-navy-900 text-white"
                            : "border-neutral-300"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {dur === "weekly"
                        ? "Flexible week-to-week • 6 curries (Tue & Fri)"
                        : "4 full weeks • 24 curries total • Best value"}
                    </p>
                    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-lg font-extrabold text-navy-900">
                        ${priceForDur}
                        <span className="text-xs font-medium text-neutral-500">
                          {dur === "weekly" ? " / week" : " / month"}
                        </span>
                      </div>
                      <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900">
                        +${DELIVERY_FEE_PRICING[dur]} delivery
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Non-Veg Pro Upgrade */}
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                4
              </span>
              <h3 className="text-base font-bold text-navy-900">
                Optional Upgrade
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setNonVegPro((prev) => !prev)}
              className={`flex w-full items-center justify-between gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
                nonVegPro
                  ? "border-gold-500 bg-gold-100/60 shadow-sm"
                  : "border-neutral-200 bg-white hover:border-neutral-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    nonVegPro
                      ? "bg-gold-500 text-white"
                      : "bg-cream-100 text-gold-600"
                  }`}
                >
                  <Flame className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-navy-900">
                      Non-Veg Pro Upgrade
                    </span>
                    <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      +${NON_VEG_PRO_PRICING[duration]}
                      {duration === "weekly" ? "/week" : "/month"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                    Upgrade your weekly vegetarian curries to premium
                    chef-selected Non-Veg Nawabi dishes across both Tuesday
                    &amp; Friday deliveries. (+$15/wk or +$40/mo)
                  </p>
                </div>
              </div>

              <div
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  nonVegPro ? "bg-uber-500" : "bg-neutral-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    nonVegPro ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Right: Sticky Summary + Canadian Interac e-Transfer + Delivery Info */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleInteracOrder}
            className="sticky top-24 rounded-3xl border border-navy-900/10 bg-cream-100/70 p-5 sm:p-6"
          >
            <h3 className="font-serif text-xl font-bold text-navy-900">
              Order Summary
            </h3>

            {/* Price Breakdown */}
            <div className="mt-4 space-y-2.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-black/5">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">
                  {PLAN_LABELS[planType].name} • {SIZE_LABELS[size].name} (
                  {duration === "weekly" ? "Weekly" : "Monthly"})
                </span>
                <span className="font-bold text-navy-900">
                  ${pricing.basePrice}
                </span>
              </div>

              {nonVegPro && (
                <div className="flex items-center justify-between text-gold-600">
                  <span className="font-medium">Non-Veg Pro Upgrade</span>
                  <span className="font-bold">+${pricing.upgradePrice}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-neutral-700">
                <span>
                  Delivery Charge (
                  {duration === "weekly" ? "Weekly" : "Monthly"})
                </span>
                <span className="font-bold text-navy-900">
                  +${pricing.deliveryFee}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span>Delivery Schedule</span>
                <span className="font-medium text-neutral-700">
                  3 Tue + 3 Fri (6 Curries/wk)
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-neutral-100 pt-3">
                <span className="text-base font-bold text-navy-900">
                  Total Due
                </span>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-navy-900">
                    ${pricing.totalPrice}
                  </span>
                  <span className="ml-1 text-xs font-medium text-neutral-500">
                    CAD {pricing.durationUnit}
                  </span>
                </div>
              </div>
            </div>

            {/* Canadian Interac e-Transfer Payment Card */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-gold-500/40 bg-navy-950 p-4 text-white shadow-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-navy-950">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase">
                      Interac e-Transfer
                    </p>
                    <p className="text-[10px] text-neutral-300">
                      Canada Bank Transfer (CAD)
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  Zero Card Fees
                </span>
              </div>

              {/* Copyable Interac Email */}
              <div className="mt-3 rounded-xl border border-white/15 bg-white/8 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-neutral-300 uppercase">
                  Send Interac e-Transfer To
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="truncate font-mono text-xs font-bold text-white">
                      {interacEmail}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(interacEmail, "email")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-navy-950 transition hover:bg-amber-300"
                  >
                    {copiedField === "email" ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                  <span className="text-neutral-300">Exact Amount:</span>
                  <div className="flex items-center gap-2">
                    <strong className="font-extrabold text-amber-300">
                      ${pricing.totalPrice}.00 CAD
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(`${pricing.totalPrice}.00`, "amount")
                      }
                      className="text-[10px] font-semibold text-neutral-300 underline hover:text-white"
                    >
                      {copiedField === "amount" ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>

              <ol className="mt-3 space-y-1 text-[11px] leading-relaxed text-neutral-200">
                <li>
                  1. Send{" "}
                  <strong className="text-white">
                    ${pricing.totalPrice}.00 CAD
                  </strong>{" "}
                  via Interac e-Transfer to{" "}
                  <strong className="text-amber-300">{interacEmail}</strong>.
                </li>
                <li>
                  2. Include your <strong className="text-white">Full Name</strong>{" "}
                  in the e-Transfer message.
                </li>
                <li>
                  3. Submit below to lock in your delivery route &amp; confirm
                  on WhatsApp.
                </li>
              </ol>
            </div>

            {/* Delivery Details */}
            <div className="mt-5 space-y-3">
              <p className="text-xs font-bold tracking-wider text-navy-900 uppercase">
                Delivery Details
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    WhatsApp / Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(437) 555-0199"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street address, Apt/Unit, City, Postal Code"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Interac Reference # / Sender Name (Optional)
                </label>
                <input
                  type="text"
                  value={interacReference}
                  onChange={(e) => setInteracReference(e.target.value)}
                  placeholder="e.g. Sent from Ayesha K. or Ref #123456"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Spice Preference / Drop-off Notes (Optional)
                </label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="e.g. Medium spice, ring bell / leave at porch"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-navy-900 focus:ring-2 focus:ring-navy-900/10"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Confirming Tiffin Order…</span>
                </>
              ) : (
                <>
                  <MessageCircle className="h-4 w-4" />
                  <span>
                    Confirm ${pricing.totalPrice} Interac Order &amp; WhatsApp
                  </span>
                </>
              )}
            </button>

            <div className="mt-3.5 space-y-1 text-center text-[11px] text-neutral-500">
              <p className="inline-flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-uber-600" />
                <span>
                  Direct Canadian Interac e-Transfer • Instant WhatsApp receipt
                </span>
              </p>
              <p className="text-neutral-500">
                Need help? Call or WhatsApp {PUBLIC_PHONE_DISPLAY}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
