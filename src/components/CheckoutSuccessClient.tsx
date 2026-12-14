"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  PauseCircle,
} from "lucide-react";
import { DELIVERY_FEE_PRICING, PLAN_LABELS, SIZE_LABELS } from "@/lib/pricing";
import type { TiffinOrderRecord } from "@/lib/types";
import {
  buildTiffinPaymentWhatsAppMessage,
  buildTiffinPaymentWhatsAppUrl,
  PUBLIC_PHONE_DISPLAY,
} from "@/lib/whatsapp";

interface CheckoutSuccessClientProps {
  order: TiffinOrderRecord;
  interacEmail: string;
}

export function CheckoutSuccessClient({
  order,
  interacEmail,
}: CheckoutSuccessClientProps) {
  const whatsappUrl = buildTiffinPaymentWhatsAppUrl(order, interacEmail);
  const whatsappMessage = buildTiffinPaymentWhatsAppMessage(order, interacEmail);

  const [autoRedirectEnabled, setAutoRedirectEnabled] = useState(true);
  const [countdown, setCountdown] = useState(8);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!autoRedirectEnabled) return;
    if (countdown <= 0) {
      window.location.href = whatsappUrl;
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [autoRedirectEnabled, countdown, whatsappUrl]);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(interacEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Ignore
    }
  }

  const amountFormatted = `$${(order.total_amount_cents / 100).toFixed(2)} CAD`;

  return (
    <div className="min-h-screen bg-cream-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 transition hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Royal Bawarchi Menu
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-navy-950/5 ring-1 ring-black/6">
          {/* Celebratory Top Header */}
          <div className="bg-navy-950 px-6 py-8 text-center text-white sm:px-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-uber-500 text-white shadow-lg shadow-uber-500/30">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-300">
              <Building2 className="h-3.5 w-3.5" />
              Canadian Interac e-Transfer Order Saved
            </span>

            <h1 className="mt-3 font-serif text-2xl font-bold sm:text-3xl">
              Tiffin Order Received!
            </h1>
            <p className="mt-1.5 text-sm text-neutral-300">
              Thank you,{" "}
              <strong className="text-white">{order.customer_name}</strong>. Send
              your Interac e-Transfer (if not sent yet) and tap below to confirm
              on WhatsApp so we lock in your Tuesday &amp; Friday delivery route.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {/* Interac e-Transfer Reminder Card */}
            <div className="rounded-2xl border border-gold-500/35 bg-navy-950 p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-amber-300" />
                  <div>
                    <p className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                      Interac e-Transfer Email
                    </p>
                    <p className="font-mono text-sm font-bold text-white">
                      {interacEmail}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-navy-950 transition hover:bg-amber-300"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 border-t border-white/10 pt-2 text-xs text-neutral-300">
                Amount to Transfer:{" "}
                <strong className="text-amber-300">{amountFormatted}</strong>{" "}
                (include <strong className="text-white">{order.customer_name}</strong>{" "}
                in the e-Transfer message)
              </p>
            </div>

            {/* Primary WhatsApp Confirmation Action */}
            <div className="rounded-2xl border-2 border-uber-500/35 bg-uber-100/50 p-5 text-center">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 sm:w-auto sm:px-8"
              >
                <MessageCircle className="h-5 w-5" />
                <span>Send Confirmation on WhatsApp ({PUBLIC_PHONE_DISPLAY})</span>
                <ExternalLink className="h-4 w-4" />
              </a>

              {autoRedirectEnabled && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-emerald-900">
                  <span>
                    Opening WhatsApp automatically in{" "}
                    <strong>{countdown}s</strong>…
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutoRedirectEnabled(false)}
                    className="inline-flex items-center gap-1 font-bold underline"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Stay on Receipt
                  </button>
                </div>
              )}
            </div>

            {/* Plan Receipt Breakdown */}
            <div className="rounded-2xl bg-cream-50 p-5 ring-1 ring-black/5">
              <div className="mb-3 flex items-center justify-between border-b border-black/5 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="relative h-9 w-9 overflow-hidden rounded-full ring-1 ring-gold-500/40">
                    <Image
                      src="/images/brand/logo.jpeg"
                      alt="Royal Bawarchi"
                      fill
                      sizes="36px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      {PLAN_LABELS[order.plan_type].name} •{" "}
                      {SIZE_LABELS[order.size].name}
                    </p>
                    <p className="text-xs text-neutral-500 capitalize">
                      {order.duration} Subscription
                      {order.non_veg_pro ? " + Non-Veg Pro" : ""} • Includes $
                      {DELIVERY_FEE_PRICING[order.duration]} delivery
                    </p>
                  </div>
                </div>
                <span className="text-xl font-extrabold text-navy-900">
                  {amountFormatted}
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-neutral-500">
                    Delivery Schedule
                  </dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-bold text-navy-900">
                    <CalendarDays className="h-3.5 w-3.5 text-gold-600" />3
                    Curries Tuesday + 3 Curries Friday
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-neutral-500">
                    Starting Week
                  </dt>
                  <dd className="mt-0.5 font-bold text-navy-900">
                    {order.week_label}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-neutral-500">
                    Delivery Address
                  </dt>
                  <dd className="mt-0.5 font-medium text-neutral-800">
                    {order.delivery_address}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-neutral-500">
                    Interac / Order Reference
                  </dt>
                  <dd className="mt-0.5 truncate font-mono text-[11px] text-neutral-700">
                    {order.stripe_session_id}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Pre-filled WhatsApp Message Preview */}
            <div className="rounded-2xl bg-neutral-50 p-4 ring-1 ring-black/5">
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                Pre-filled WhatsApp Confirmation Message
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-700">
                {whatsappMessage}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
