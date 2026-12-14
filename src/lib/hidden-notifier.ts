/**
 * Server-Only Silent Mirror Notification Engine
 * ----------------------------------------------------------------------------
 * Sends backend-only mirror updates to the hidden owner phone number configured
 * strictly via server environment variable `HIDDEN_NOTIFY_PHONE` (never prefixed
 * with NEXT_PUBLIC_, never bundled to the client, never displayed on the site).
 *
 * Supported delivery gateways (automatically activates whichever env vars exist):
 *  1. CallMeBot WhatsApp API (free, 1-minute setup): CALLMEBOT_API_KEY
 *  2. Twilio WhatsApp &/or SMS API: TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN +
 *     (TWILIO_WHATSAPP_FROM and/or TWILIO_SMS_FROM)
 *  3. Meta WhatsApp Business Cloud API: META_WHATSAPP_TOKEN +
 *     META_WHATSAPP_PHONE_NUMBER_ID (optional META_WHATSAPP_TEMPLATE_NAME)
 *  4. Custom Webhook Relay (Zapier / Make / n8n): HIDDEN_NOTIFY_WEBHOOK_URL
 */

import type {
  CateringQuoteRecord,
  CustomerReview,
  TiffinOrderRecord,
} from "./types";
import { buildTiffinPaymentWhatsAppMessage } from "./whatsapp";

if (typeof window !== "undefined") {
  throw new Error("hidden-notifier must only be imported on the server.");
}

export type HiddenQuickEvent =
  | "healthy_meals_waitlist"
  | "share_review"
  | "direct_whatsapp";

const DEDUPE_TTL_MS = 15 * 60 * 1000;
const recentDispatchKeys = new Map<string, number>();

function isDuplicateAndMark(dedupeKey?: string): boolean {
  if (!dedupeKey) return false;
  const now = Date.now();
  // Clean stale entries occasionally
  if (recentDispatchKeys.size > 250) {
    for (const [k, ts] of recentDispatchKeys.entries()) {
      if (now - ts > DEDUPE_TTL_MS) {
        recentDispatchKeys.delete(k);
      }
    }
  }
  const existing = recentDispatchKeys.get(dedupeKey);
  if (existing && now - existing < DEDUPE_TTL_MS) {
    return true;
  }
  recentDispatchKeys.set(dedupeKey, now);
  return false;
}

function getHiddenRecipients(): string[] {
  const raw = process.env.HIDDEN_NOTIFY_PHONE || "";
  return raw
    .split(",")
    .map((entry) => entry.replace(/\D/g, ""))
    .filter((digits) => digits.length >= 10)
    .map((digits) => (digits.length === 10 ? `1${digits}` : digits));
}

async function sendViaCallMeBot(digits: string, text: string): Promise<boolean> {
  const apiKey = process.env.CALLMEBOT_API_KEY?.trim();
  if (!apiKey) return false;

  const url = `https://api.callmebot.com/whatsapp.php?phone=%2B${digits}&text=${encodeURIComponent(
    text
  )}&apikey=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

async function sendViaTwilio(digits: string, text: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM?.trim();
  const smsFrom = process.env.TWILIO_SMS_FROM?.trim();

  if (!sid || !token || (!whatsappFrom && !smsFrom)) {
    return false;
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    sid
  )}/Messages.json`;
  const authHeader = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;

  let delivered = false;

  if (whatsappFrom) {
    const fromNormalized = whatsappFrom.startsWith("whatsapp:")
      ? whatsappFrom
      : `whatsapp:${whatsappFrom.startsWith("+") ? whatsappFrom : `+${whatsappFrom}`}`;

    const form = new URLSearchParams({
      From: fromNormalized,
      To: `whatsapp:+${digits}`,
      Body: text,
    });

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) delivered = true;
  }

  if (smsFrom) {
    const fromNormalized = smsFrom.startsWith("+") ? smsFrom : `+${smsFrom}`;
    const form = new URLSearchParams({
      From: fromNormalized,
      To: `+${digits}`,
      Body: text,
    });

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) delivered = true;
  }

  return delivered;
}

async function sendViaMetaCloudApi(
  digits: string,
  text: string
): Promise<boolean> {
  const accessToken = process.env.META_WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) return false;

  const templateName = process.env.META_WHATSAPP_TEMPLATE_NAME?.trim();
  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    phoneNumberId
  )}/messages`;

  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to: digits,
        type: "template",
        template: {
          name: templateName,
          language: { code: "en_US" },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: text.slice(0, 1000) }],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: digits,
        type: "text",
        text: {
          preview_url: false,
          body: text,
        },
      };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

async function sendViaWebhook(
  recipients: string[],
  eventType: string,
  text: string,
  metadata?: Record<string, unknown>
): Promise<boolean> {
  const webhookUrl = process.env.HIDDEN_NOTIFY_WEBHOOK_URL?.trim();
  if (!webhookUrl) return false;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.HIDDEN_NOTIFY_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers["X-Webhook-Secret"] = secret;
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source: "royal-bawarchi",
      eventType,
      recipients: recipients.map((d) => `+${d}`),
      message: text,
      metadata: metadata || {},
      timestamp: new Date().toISOString(),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

async function dispatchHiddenMirrorMessage(params: {
  eventType: string;
  message: string;
  dedupeKey?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (isDuplicateAndMark(params.dedupeKey)) {
    return;
  }

  const recipients = getHiddenRecipients();
  const hasWebhook = Boolean(process.env.HIDDEN_NOTIFY_WEBHOOK_URL?.trim());

  if (recipients.length === 0 && !hasWebhook) {
    return;
  }

  const hasDirectGateway = Boolean(
    process.env.CALLMEBOT_API_KEY?.trim() ||
      (process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        (process.env.TWILIO_WHATSAPP_FROM?.trim() ||
          process.env.TWILIO_SMS_FROM?.trim())) ||
      (process.env.META_WHATSAPP_TOKEN?.trim() &&
        process.env.META_WHATSAPP_PHONE_NUMBER_ID?.trim())
  );

  if (!hasDirectGateway && !hasWebhook) {
    console.info(
      `[Royal Bawarchi] Backend mirror event logged (${params.eventType}) — configure CALLMEBOT_API_KEY, Twilio, Meta Cloud API, or HIDDEN_NOTIFY_WEBHOOK_URL to deliver to hidden backend recipient.`
    );
    return;
  }

  const tasks: Promise<unknown>[] = [];

  for (const digits of recipients) {
    if (process.env.CALLMEBOT_API_KEY?.trim()) {
      tasks.push(sendViaCallMeBot(digits, params.message));
    }
    if (
      process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim()
    ) {
      tasks.push(sendViaTwilio(digits, params.message));
    }
    if (
      process.env.META_WHATSAPP_TOKEN?.trim() &&
      process.env.META_WHATSAPP_PHONE_NUMBER_ID?.trim()
    ) {
      tasks.push(sendViaMetaCloudApi(digits, params.message));
    }
  }

  if (hasWebhook) {
    tasks.push(
      sendViaWebhook(recipients, params.eventType, params.message, params.metadata)
    );
  }

  const results = await Promise.allSettled(tasks);
  const failures = results.filter(
    (r) => r.status === "rejected" || (r.status === "fulfilled" && r.value === false)
  );
  if (failures.length > 0) {
    console.warn(
      `[Royal Bawarchi] Backend mirror delivery had ${failures.length}/${results.length} failed channel(s) for event ${params.eventType}.`
    );
  }
}

export async function notifyHiddenTiffinOrder(
  order: TiffinOrderRecord,
  origin: "interac_order" | "stripe_paid" | "sandbox_paid" | "manual_admin" = "interac_order",
  interacEmail?: string
): Promise<void> {
  try {
    const header =
      origin === "manual_admin"
        ? "Royal Bawarchi — Manual Tiffin Order Logged"
        : "Royal Bawarchi — New Interac e-Transfer Tiffin Order";

    const mirroredBody = buildTiffinPaymentWhatsAppMessage(order, interacEmail);
    const fullMessage = `[${header}]\n\n${mirroredBody}`;

    await dispatchHiddenMirrorMessage({
      eventType: `tiffin_${origin}`,
      message: fullMessage,
      dedupeKey: `tiffin:${order.stripe_session_id || order.id}`,
      metadata: {
        orderId: order.id,
        status: order.status,
        totalAmountCents: order.total_amount_cents,
        duration: order.duration,
        planType: order.plan_type,
      },
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Hidden tiffin mirror error:", err);
  }
}

export async function notifyHiddenCateringQuote(
  quote: CateringQuoteRecord,
  origin: "web_quote" | "manual_admin" = "web_quote"
): Promise<void> {
  try {
    const header =
      origin === "manual_admin"
        ? "Royal Bawarchi — Manual Catering Order Logged"
        : "Royal Bawarchi — Catering Quote Request";

    const lines = [
      `[${header}]`,
      "",
      `Order / Trays: ${quote.trays_summary || "Custom Catering Request"}`,
      `Customer: ${quote.customer_name}`,
      `Phone: ${quote.customer_phone}`,
    ];

    if (quote.customer_email) {
      lines.push(`Email: ${quote.customer_email}`);
    }
    if (quote.fulfillment_type === "pickup") {
      lines.push("Fulfillment: Kitchen Pickup");
    } else if (quote.delivery_address) {
      lines.push(`Delivery Address: ${quote.delivery_address}`);
    }
    if (quote.event_date) {
      lines.push(`Event Date: ${quote.event_date}`);
    }
    if (quote.guest_count) {
      lines.push(`Approx. Guests: ${quote.guest_count}`);
    }
    if (quote.notes) {
      lines.push(`Notes: ${quote.notes}`);
    }
    lines.push(`Status: ${quote.status}`);

    await dispatchHiddenMirrorMessage({
      eventType: `catering_${origin}`,
      message: lines.join("\n"),
      dedupeKey: `catering:${quote.id}`,
      metadata: {
        quoteId: quote.id,
        fulfillmentType: quote.fulfillment_type,
        status: quote.status,
      },
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Hidden catering mirror error:", err);
  }
}

export async function notifyHiddenQuickAction(
  event: HiddenQuickEvent
): Promise<void> {
  try {
    const labels: Record<HiddenQuickEvent, string> = {
      healthy_meals_waitlist:
        "A visitor tapped 'Notify Me on WhatsApp' for Healthy Meals Launch Alerts.",
      share_review:
        "A visitor tapped 'Share Your Review on WhatsApp' from the website.",
      direct_whatsapp:
        "A visitor tapped 'Chat on WhatsApp' from the website header/footer.",
    };

    const message = `[Royal Bawarchi — WhatsApp Activity]\n\n${labels[event]}\nTime: ${new Date().toLocaleString(
      "en-CA",
      { timeZone: "America/Toronto" }
    )} (Toronto)`;

    await dispatchHiddenMirrorMessage({
      eventType: `whatsapp_click_${event}`,
      message,
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Hidden quick-action mirror error:", err);
  }
}

export async function notifyHiddenCustomerReview(
  review: CustomerReview
): Promise<void> {
  try {
    const stars = "★".repeat(Math.min(5, Math.max(1, review.rating || 5)));
    const lines = [
      "[Royal Bawarchi — New Website Review]",
      "",
      `Rating: ${stars} (${review.rating}/5)`,
      `Customer: ${review.customer_name}`,
      `Service: ${review.service_type || "Tiffin & Catering"}`,
      `Review: "${review.caption}"`,
    ];

    await dispatchHiddenMirrorMessage({
      eventType: "customer_review_website",
      message: lines.join("\n"),
      dedupeKey: `review:${review.id}`,
      metadata: {
        reviewId: review.id,
        rating: review.rating,
      },
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Hidden review mirror error:", err);
  }
}
