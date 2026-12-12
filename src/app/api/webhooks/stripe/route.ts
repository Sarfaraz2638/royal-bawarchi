import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getTiffinOrderBySessionId, saveTiffinOrder } from "@/lib/data-store";
import { notifyHiddenTiffinOrder } from "@/lib/hidden-notifier";
import { isStripeConfigured } from "@/lib/supabase/config";
import type { TiffinDuration, TiffinPlanType, TiffinSize } from "@/lib/types";

export async function POST(request: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 400 }
    );
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  let event: Stripe.Event;

  try {
    if (webhookSecret && signature && !webhookSecret.includes("your_webhook")) {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } else {
      event = JSON.parse(rawBody) as Stripe.Event;
    }
  } catch (err) {
    return NextResponse.json(
      {
        error: `Webhook signature verification failed: ${
          err instanceof Error ? err.message : "unknown"
        }`,
      },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const existing = await getTiffinOrderBySessionId(session.id);

    if (existing) {
      const updated = await saveTiffinOrder({ ...existing, status: "paid" });
      await notifyHiddenTiffinOrder(updated, "stripe_paid");
    } else if (session.metadata) {
      const m = session.metadata;
      const saved = await saveTiffinOrder({
        id: m.order_id || `ord-${session.id.slice(-8)}`,
        stripe_session_id: session.id,
        customer_name: m.customer_name || "Customer",
        customer_phone: m.customer_phone || "",
        customer_email: session.customer_email || "",
        delivery_address: m.delivery_address || "",
        delivery_notes: m.delivery_notes || "",
        plan_type: (m.plan_type as TiffinPlanType) || "full_meal",
        size: (m.size as TiffinSize) || "large",
        duration: (m.duration as TiffinDuration) || "weekly",
        non_veg_pro: m.non_veg_pro === "true",
        total_amount_cents: session.amount_total ?? 0,
        status: "paid",
        week_label: m.week_label || "",
        created_at: new Date().toISOString(),
      });
      await notifyHiddenTiffinOrder(saved, "stripe_paid");
    }
  }

  return NextResponse.json({ received: true });
}
