import { DELIVERY_FEE_PRICING, PLAN_LABELS, SIZE_LABELS } from "./pricing";
import type {
  CateringItem,
  FulfillmentType,
  TiffinOrderRecord,
  TraySize,
} from "./types";

export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "14373653933";

/** Public display phone & tel: URI (always the main public number +1 437-365-3933) */
export const PUBLIC_PHONE_DISPLAY = formatNorthAmericanPhone(WHATSAPP_NUMBER);
export const PUBLIC_TEL_HREF = `tel:+${WHATSAPP_NUMBER.replace(/\D/g, "")}`;

function formatNorthAmericanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return `+${digits}`;
}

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
  customerPhone?: string;
  customerEmail?: string;
  fulfillmentType?: FulfillmentType;
  deliveryAddress?: string;
  eventDate?: string;
  guestCount?: string;
  notes?: string;
}

export function summarizeCateringTrays(entries: CateringCartEntry[]): string {
  return entries
    .filter((e) => e.quantity > 0)
    .map((e) => {
      const sizeLabel = TRAY_SIZE_DISPLAY[e.size];
      const trayWord = e.quantity === 1 ? "Tray" : "Trays";
      return `${e.quantity} ${sizeLabel} ${e.item.name} ${trayWord}`;
    })
    .join(", ");
}

export function buildCateringWhatsAppMessage(
  entries: CateringCartEntry[],
  meta?: CateringEventMeta
): string {
  const summary = summarizeCateringTrays(entries);
  let message = `Hi, I would like to place a catering order for: ${summary}.`;

  const extras: string[] = [];
  if (meta?.customerName?.trim()) {
    extras.push(`Name: ${meta.customerName.trim()}`);
  }
  if (meta?.customerPhone?.trim()) {
    extras.push(`Phone: ${meta.customerPhone.trim()}`);
  }
  if (meta?.fulfillmentType === "pickup") {
    extras.push("Fulfillment: Kitchen Pickup");
  } else if (meta?.deliveryAddress?.trim()) {
    extras.push(`Delivery Address: ${meta.deliveryAddress.trim()}`);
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
  order: TiffinOrderRecord,
  interacEmail?: string
): string {
  const planName = PLAN_LABELS[order.plan_type].name;
  const sizeName = SIZE_LABELS[order.size].name;
  const durationName = order.duration === "weekly" ? "Weekly" : "Monthly";
  const amountFormatted = `$${(order.total_amount_cents / 100).toFixed(2)} CAD`;

  const deliveryFee = DELIVERY_FEE_PRICING[order.duration];
  const lines = [
    `Hi Royal Bawarchi! I have placed my Tiffin Service order via Interac e-Transfer.`,
    "",
    `Plan: ${planName} — ${sizeName} (${durationName})`,
    `Non-Veg Pro Upgrade: ${order.non_veg_pro ? "Yes (All Non-Veg Upgrade)" : "Standard"}`,
    `Delivery Charge: $${deliveryFee} (${durationName})`,
    `Total Amount: ${amountFormatted}`,
    `Payment Method: Interac e-Transfer (Canada)`,
  ];

  if (interacEmail?.trim()) {
    lines.push(`Interac e-Transfer Email: ${interacEmail.trim()}`);
  }

  lines.push(
    `Starting Menu: ${order.week_label}`,
    `Delivery Schedule: 3 Curries Tuesday + 3 Curries Friday`,
    "",
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Email: ${order.customer_email}`,
    `Delivery Address: ${order.delivery_address}`
  );

  if (order.delivery_notes?.trim()) {
    lines.push(`Delivery Notes: ${order.delivery_notes.trim()}`);
  }

  lines.push(`Order / Interac Ref: ${order.stripe_session_id}`);
  return lines.join("\n");
}

export function buildTiffinPaymentWhatsAppUrl(
  order: TiffinOrderRecord,
  interacEmail?: string
): string {
  const text = buildTiffinPaymentWhatsAppMessage(order, interacEmail);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function buildHealthyMealsWhatsAppUrl(): string {
  const text =
    "Hi Royal Bawarchi! Please notify me as soon as the Healthy Meals Tiffin plan launches.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
