"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ChefHat,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { CateringItem, TraySize } from "@/lib/types";
import {
  buildCateringWhatsAppMessage,
  buildCateringWhatsAppUrl,
  type CateringCartEntry,
} from "@/lib/whatsapp";

export type CateringQuantities = Record<string, Record<TraySize, number>>;

interface CateringTabProps {
  items: CateringItem[];
  quantities: CateringQuantities;
  onUpdateQuantity: (itemId: string, size: TraySize, delta: number) => void;
  onClearCart: () => void;
  isDrawerOpen: boolean;
  onSetDrawerOpen: (open: boolean) => void;
}

const TRAY_OPTIONS: { key: TraySize; label: string }[] = [
  { key: "small", label: "Small Tray" },
  { key: "medium", label: "Medium Tray" },
  { key: "large", label: "Large Tray" },
];

export function CateringTab({
  items,
  quantities,
  onUpdateQuantity,
  onClearCart,
  isDrawerOpen,
  onSetDrawerOpen,
}: CateringTabProps) {
  const availableItems = useMemo(
    () => items.filter((item) => item.is_available),
    [items]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(availableItems.map((i) => i.category)));
    return ["All", ...unique];
  }, [availableItems]);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [customerName, setCustomerName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [notes, setNotes] = useState("");

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All") return availableItems;
    return availableItems.filter((item) => item.category === selectedCategory);
  }, [availableItems, selectedCategory]);

  const cartEntries: CateringCartEntry[] = useMemo(() => {
    const entries: CateringCartEntry[] = [];
    for (const item of availableItems) {
      const q = quantities[item.id];
      if (!q) continue;
      for (const size of ["small", "medium", "large"] as TraySize[]) {
        if ((q[size] || 0) > 0) {
          entries.push({ item, size, quantity: q[size] });
        }
      }
    }
    return entries;
  }, [availableItems, quantities]);

  const totalTrays = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries]
  );

  const whatsappPreview = useMemo(() => {
    if (cartEntries.length === 0) return "";
    return buildCateringWhatsAppMessage(cartEntries, {
      customerName,
      eventDate,
      guestCount,
      notes,
    });
  }, [cartEntries, customerName, eventDate, guestCount, notes]);

  function handleSendWhatsAppQuote() {
    if (cartEntries.length === 0) return;
    const url = buildCateringWhatsAppUrl(cartEntries, {
      customerName,
      eventDate,
      guestCount,
      notes,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Header & Quote-Based Positioning (Zero Prices Shown) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-600">
            <ChefHat className="h-3.5 w-3.5" />
            <span>Custom Tray Catering • Quote via WhatsApp</span>
          </div>
          <h2 className="mt-2.5 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            Build Your Royal Event Tray Order
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-neutral-600">
            Select your preferred Small, Medium, or Large trays below. Because
            every celebration is tailored to guest count and accompaniments,
            pricing is provided directly on WhatsApp — no upfront payment
            required.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 ring-1 ring-black/5 shadow-sm">
          <Users className="h-4 w-4 text-gold-600" />
          <span>Weddings • Dawats • Corporate Lunches</span>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                active
                  ? "bg-navy-900 text-white shadow-sm"
                  : "bg-white text-neutral-700 ring-1 ring-black/8 hover:bg-cream-100"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Catering Menu Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const itemQty = quantities[item.id] || {
              small: 0,
              medium: 0,
              large: 0,
            };
            const itemTotal =
              (itemQty.small || 0) +
              (itemQty.medium || 0) +
              (itemQty.large || 0);
            const isLocalUpload =
              item.image_url.startsWith("/uploads/") ||
              item.image_url.startsWith("/api/uploads/");

            const servesMap: Record<TraySize, string> = {
              small: item.serves_small,
              medium: item.serves_medium,
              large: item.serves_large,
            };

            return (
              <article
                key={item.id}
                className={`flex flex-col overflow-hidden rounded-2xl bg-white transition-all duration-200 ${
                  itemTotal > 0
                    ? "ring-2 ring-uber-500 shadow-md"
                    : "ring-1 ring-black/6 shadow-sm hover:shadow-md"
                }`}
              >
                {/* Dish Image */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-100">
                  <Image
                    src={item.image_url}
                    alt={item.name}
                    fill
                    unoptimized={isLocalUpload}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />

                  {item.is_popular && (
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                      <ThumbsUp className="h-3 w-3" />
                      <span>Crowd Favorite</span>
                    </div>
                  )}

                  <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800 shadow-sm">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        item.dietary === "veg" ? "bg-emerald-600" : "bg-red-600"
                      }`}
                    />
                    <span>{item.dietary === "veg" ? "Veg" : "Non-Veg"}</span>
                  </div>

                  {itemTotal > 0 && (
                    <div className="absolute right-3 bottom-3 rounded-full bg-uber-500 px-3 py-1 text-xs font-bold text-white shadow-md">
                      {itemTotal} {itemTotal === 1 ? "Tray" : "Trays"} Added
                    </div>
                  )}
                </div>

                {/* Dish Info & Tray Selectors */}
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="mb-1 text-[11px] font-bold tracking-wider text-gold-600 uppercase">
                    {item.category}
                  </div>
                  <h3 className="text-lg font-bold text-navy-900 leading-snug">
                    {item.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                    {item.description}
                  </p>

                  {/* Tray Quantity Controls */}
                  <div className="mt-4 space-y-2 border-t border-neutral-100 pt-4">
                    <div className="flex items-center justify-between text-[11px] font-bold tracking-wide text-neutral-400 uppercase">
                      <span>Select Tray Size</span>
                      <span>Quote on WhatsApp</span>
                    </div>

                    {TRAY_OPTIONS.map(({ key, label }) => {
                      const count = itemQty[key] || 0;
                      return (
                        <div
                          key={key}
                          className={`flex items-center justify-between rounded-xl px-3 py-2 transition ${
                            count > 0
                              ? "bg-uber-100/70 ring-1 ring-uber-500/30"
                              : "bg-cream-100/80"
                          }`}
                        >
                          <div>
                            <span className="block text-xs font-bold text-navy-900">
                              {label}
                            </span>
                            <span className="block text-[11px] text-neutral-500">
                              {servesMap[key]}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Decrease ${label} for ${item.name}`}
                              onClick={() => onUpdateQuantity(item.id, key, -1)}
                              disabled={count === 0}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-navy-900 ring-1 ring-black/10 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-extrabold text-navy-900">
                              {count}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${label} for ${item.name}`}
                              onClick={() => onUpdateQuantity(item.id, key, 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-white transition hover:bg-navy-800"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center text-sm text-neutral-500">
          No catering items available in this category right now.
        </div>
      )}

      {/* Sticky Uber Eats-style Floating Bottom Quote Bar */}
      {totalTrays > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-2xl px-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-navy-900 p-3 text-white shadow-2xl shadow-navy-950/35 ring-1 ring-white/15 sm:px-5 sm:py-3.5">
            <button
              type="button"
              onClick={() => onSetDrawerOpen(true)}
              className="flex items-center gap-3 text-left"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-uber-500 text-sm font-extrabold text-white">
                {totalTrays}
              </span>
              <div>
                <span className="block text-sm font-bold">
                  {totalTrays} {totalTrays === 1 ? "Tray" : "Trays"} Selected
                </span>
                <span className="block text-[11px] text-neutral-300">
                  Tap to review trays &amp; add event notes
                </span>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSetDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-uber-600 sm:px-5 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Place Order / Get Quote</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Catering Quote Review Slide-Over Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy-950/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Catering Quote Summary"
        >
          <div
            className="absolute inset-0"
            onClick={() => onSetDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-100 text-gold-600">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-serif text-lg font-bold text-navy-900">
                    Your Catering Tray Quote
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {totalTrays} {totalTrays === 1 ? "tray" : "trays"} • Sent
                    directly to WhatsApp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-cream-100 text-neutral-600 transition hover:bg-neutral-200"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {cartEntries.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500">
                  No trays selected yet. Add trays from the catering menu to
                  request a quote.
                </div>
              ) : (
                <>
                  {/* Selected Trays List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
                        Selected Trays
                      </span>
                      <button
                        type="button"
                        onClick={onClearCart}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Clear All
                      </button>
                    </div>

                    {cartEntries.map((entry) => (
                      <div
                        key={`${entry.item.id}-${entry.size}`}
                        className="flex items-center justify-between gap-3 rounded-xl bg-cream-100/80 p-3 ring-1 ring-black/5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-navy-900">
                            {entry.item.name}
                          </p>
                          <p className="text-xs font-medium text-gold-600 capitalize">
                            {entry.size} Tray
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(entry.item.id, entry.size, -1)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-navy-900 ring-1 ring-black/10"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-sm font-bold text-navy-900">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(entry.item.id, entry.size, 1)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Optional Event Details */}
                  <div className="space-y-3 border-t border-neutral-100 pt-4">
                    <span className="block text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Event Details (Optional)
                    </span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-navy-900"
                      />
                      <input
                        type="text"
                        value={guestCount}
                        onChange={(e) => setGuestCount(e.target.value)}
                        placeholder="Guests (e.g. 60)"
                        className="w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-navy-900"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Spice level, delivery city, or special requests..."
                      className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                    />
                  </div>

                  {/* Live WhatsApp Message Preview */}
                  <div className="rounded-2xl bg-emerald-50 p-3.5 ring-1 ring-emerald-200/80">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>WhatsApp Message Preview</span>
                    </div>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-emerald-950">
                      {whatsappPreview}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer CTA */}
            <div className="border-t border-neutral-100 bg-cream-50 p-4">
              <button
                type="button"
                disabled={cartEntries.length === 0}
                onClick={handleSendWhatsAppQuote}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Place Order / Get Quote on WhatsApp</span>
              </button>
              <p className="mt-2 text-center text-[11px] text-neutral-500">
                Opens WhatsApp chat with Royal Bawarchi (+1 437-365-3933). No
                card required.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
