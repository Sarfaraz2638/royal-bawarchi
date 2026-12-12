import crypto from "crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { saveTiffinOrder } from "@/lib/data-store";
import { notifyHiddenTiffinOrder } from "@/lib/hidden-notifier";
import {
  calculateTiffinPrice,
  NON_VEG_PRO_PRICING,
  PLAN_LABELS,
  SIZE_LABELS,
} from "@/lib/pricing";
import { getSiteUrl, isStripeConfigured } from "@/lib/supabase/config";
import type {
  TiffinDuration,
  TiffinOrderRecord,
  TiffinPlanType,
  TiffinSize,
} from "@/lib/types";

const VALID_PLAN_TYPES = new Set<TiffinPlanType>(["full_meal", "curry_only"]);
const VALID_SIZES = new Set<TiffinSize>(["medium", "large"]);
const VALID_DURATIONS = new Set<TiffinDuration>(["weekly", "monthly"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      planType?: TiffinPlanType;
      size?: TiffinSize;
      duration?: TiffinDuration;
      nonVegPro?: boolean;
      weekLabel?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      deliveryAddress?: string;
      deliveryNotes?: string;
    };

    if (
      !body.planType ||
      !VALID_PLAN_TYPES.has(body.planType) ||
      !body.size ||
      !VALID_SIZES.has(body.size) ||
      !body.duration ||
      !VALID_DURATIONS.has(body.duration)
    ) {
      return NextResponse.json(
        { error: "Invalid tiffin plan configuration." },
        { status: 400 }
      );
    }

    const customerName = body.customerName?.trim() || "";
    const customerPhone = body.customerPhone?.trim() || "";
    const customerEmail = body.customerEmail?.trim() || "";
    const deliveryAddress = body.deliveryAddress?.trim() || "";
    const deliveryNotes = body.deliveryNotes?.trim() || "";
    const weekLabel = body.weekLabel?.trim() || "Current Weekly Menu";
    const nonVegPro = Boolean(body.nonVegPro);

    if (!customerName || !customerPhone || !customerEmail || !deliveryAddress) {
      return NextResponse.json(
        { error: "Please complete all required customer delivery fields." },
        { status: 400 }
      );
    }

    // Always calculate pricing authoritatively on the server
    const calculated = calculateTiffinPrice({
      planType: body.planType,
      size: body.size,
      duration: body.duration,
      nonVegPro,
    });

    const origin = request.headers.get("origin") || undefined;
    const siteUrl = getSiteUrl(origin);
    const orderId = `ord-${crypto.randomUUID().slice(0, 10)}`;

    // Live Stripe Checkout flow
    if (isStripeConfigured()) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
        {
          quantity: 1,
          price_data: {
            currency: "cad",
            unit_amount: calculated.basePrice * 100,
            product_data: {
              name: `Royal Bawarchi Tiffin — ${PLAN_LABELS[body.planType].name} (${SIZE_LABELS[body.size].name}, ${body.duration === "weekly" ? "Weekly" : "Monthly"})`,
              description: `6 chef-crafted curries/week (3 Tuesday + 3 Friday). Starting ${weekLabel}.`,
            },
          },
        },
      ];

      if (nonVegPro) {
        lineItems.push({
          quantity: 1,
          price_data: {
            currency: "cad",
            unit_amount: NON_VEG_PRO_PRICING[body.duration] * 100,
            product_data: {
              name: `Non-Veg Pro Upgrade (${body.duration === "weekly" ? "Weekly" : "Monthly"})`,
              description:
                "Replaces vegetarian tiffin items with extra premium Non-Veg Nawabi curries.",
            },
          },
        });
      }

      lineItems.push({
        quantity: 1,
        price_data: {
          currency: "cad",
          unit_amount: calculated.deliveryFee * 100,
          product_data: {
            name: `Tiffin Delivery Charge (${body.duration === "weekly" ? "Weekly" : "Monthly"})`,
            description:
              body.duration === "weekly"
                ? "Tuesday & Friday doorstep delivery ($15/week)."
                : "4 weeks of Tuesday & Friday doorstep delivery ($40/month).",
          },
        },
      });

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: customerEmail,
        line_items: lineItems,
        metadata: {
          order_id: orderId,
          plan_type: body.planType,
          size: body.size,
          duration: body.duration,
          non_veg_pro: String(nonVegPro),
          delivery_fee_cents: String(calculated.deliveryFee * 100),
          week_label: weekLabel,
          customer_name: customerName,
          customer_phone: customerPhone,
          delivery_address: deliveryAddress.slice(0, 450),
          delivery_notes: deliveryNotes.slice(0, 450),
        },
        success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl}/?canceled=1#plan-configurator`,
      });

      const orderRecord: TiffinOrderRecord = {
        id: orderId,
        stripe_session_id: session.id,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        delivery_address: deliveryAddress,
        delivery_notes: deliveryNotes,
        plan_type: body.planType,
        size: body.size,
        duration: body.duration,
        non_veg_pro: nonVegPro,
        total_amount_cents: calculated.totalCents,
        status: "pending",
        week_label: weekLabel,
        created_at: new Date().toISOString(),
      };

      await saveTiffinOrder(orderRecord);

      return NextResponse.json({
        ok: true,
        url: session.url,
        sessionId: session.id,
      });
    }

    // Local Preview / Sandbox Fallback (when STRIPE_SECRET_KEY is not set yet)
    const demoSessionId = `cs_demo_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
    const demoOrder: TiffinOrderRecord = {
      id: orderId,
      stripe_session_id: demoSessionId,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail,
      delivery_address: deliveryAddress,
      delivery_notes: deliveryNotes,
      plan_type: body.planType,
      size: body.size,
      duration: body.duration,
      non_veg_pro: nonVegPro,
      total_amount_cents: calculated.totalCents,
      status: "demo_paid",
      week_label: weekLabel,
      created_at: new Date().toISOString(),
    };

    await saveTiffinOrder(demoOrder);
    await notifyHiddenTiffinOrder(demoOrder, "sandbox_paid");

    return NextResponse.json({
      ok: true,
      mode: "sandbox",
      sessionId: demoSessionId,
      url: `${siteUrl}/checkout/success?session_id=${encodeURIComponent(demoSessionId)}&demo=1`,
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Stripe checkout error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not start Stripe checkout session.",
      },
      { status: 500 }
    );
  }
}
