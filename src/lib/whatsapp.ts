import { PLAN_LABELS, SIZE_LABELS } from "./pricing";
import type { CateringItem, TiffinOrderRecord, TraySize } from "./types";

export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "14373653933";

const TRAY_SIZE_DISPLAY: Record<TraySize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
};

export interface CateringCartEntry {
  item: CateringItem;
  size: TraySize;
  quantity: number;
}

export interface CateringEventMeta {
  customerName?: string;
  eventDate?: string;
  guestCount?: string;
  notes?: string;
}

export function buildCateringWhatsAppMessage(
  entries: CateringCartEntry[],
  meta?: CateringEventMeta
): string {
  const parts = entries
    .filter((e) => e.quantity > 0)
    .map((e) => {
      const sizeLabel = TRAY_SIZE_DISPLAY[e.size];
      const trayWord = e.quantity === 1 ? "Tray" : "Trays";
      return `${e.quantity} ${sizeLabel} ${e.item.name} ${trayWord}`;
    });

  let message = `Hi, I would like to place a catering order for: ${parts.join(", ")}.`;

  const extras: string[] = [];
  if (meta?.customerName?.trim()) {
    extras.push(`Name: ${meta.customerName.trim()}`);
  }
  if (meta?.eventDate?.trim()) {
    extras.push(`Event Date: ${meta.eventDate.trim()}`);
  }
  if (meta?.guestCount?.trim()) {
    extras.push(`Approx. Guests: ${meta.guestCount.trim()}`);
  }
  if (meta?.notes?.trim()) {
    extras.push(`Notes: ${meta.notes.trim()}`);
  }

  if (extras.length > 0) {
    message += `\n\n${extras.join("\n")}`;
  }

  message += "\n\nPlease share pricing and availability. Thank you!";
  return message;
}

export function buildCateringWhatsAppUrl(
  entries: CateringCartEntry[],
  meta?: CateringEventMeta
): string {
  const text = buildCateringWhatsAppMessage(entries, meta);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function buildTiffinPaymentWhatsAppMessage(
  order: TiffinOrderRecord
): string {
  const planName = PLAN_LABELS[order.plan_type].name;
  const sizeName = SIZE_LABELS[order.size].name;
  const durationName = order.duration === "weekly" ? "Weekly" : "Monthly";
  const amountFormatted = `$${(order.total_amount_cents / 100).toFixed(2)}`;
  const statusTag =
    order.status === "demo_paid"
      ? "Sandbox Test Confirmed"
      : "Stripe Payment Confirmed";

  const lines = [
    `Hi Royal Bawarchi! I have completed my Tiffin Service payment (${statusTag}).`,
    "",
    `Plan: ${planName} — ${sizeName} (${durationName})`,
    `Non-Veg Pro Upgrade: ${order.non_veg_pro ? "Yes (All Non-Veg Upgrade)" : "Standard"}`,
    `Total Paid: ${amountFormatted}`,
    `Starting Menu: ${order.week_label}`,
    `Delivery Schedule: 3 Curries Tuesday + 3 Curries Friday`,
    "",
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Email: ${order.customer_email}`,
    `Delivery Address: ${order.delivery_address}`,
  ];

  if (order.delivery_notes?.trim()) {
    lines.push(`Delivery Notes: ${order.delivery_notes.trim()}`);
  }

  lines.push(`Payment Ref: ${order.stripe_session_id}`);
  return lines.join("\n");
}

export function buildTiffinPaymentWhatsAppUrl(
  order: TiffinOrderRecord
): string {
  const text = buildTiffinPaymentWhatsAppMessage(order);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function buildHealthyMealsWhatsAppUrl(): string {
  const text =
    "Hi Royal Bawarchi! Please notify me as soon as the Healthy Meals Tiffin plan launches.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
