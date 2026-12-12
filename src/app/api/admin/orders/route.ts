import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteCateringQuote,
  deleteTiffinOrder,
  getAdminOperationsData,
  saveCateringQuote,
  saveTiffinOrder,
  updateCateringQuote,
  updateTiffinOrder,
} from "@/lib/data-store";
import {
  notifyHiddenCateringQuote,
  notifyHiddenTiffinOrder,
} from "@/lib/hidden-notifier";
import { calculateTiffinPrice } from "@/lib/pricing";
import type {
  CateringQuoteStatus,
  FulfillmentType,
  TiffinDeliveryStatus,
  TiffinDuration,
  TiffinPlanType,
  TiffinSize,
} from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await getAdminOperationsData();
  return NextResponse.json({ ok: true, ...data });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      kind?: "tiffin" | "catering";
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      deliveryAddress?: string;
      notes?: string;
      // Tiffin specific
      planType?: TiffinPlanType;
      size?: TiffinSize;
      duration?: TiffinDuration;
      nonVegPro?: boolean;
      weekLabel?: string;
      // Catering specific
      fulfillmentType?: FulfillmentType;
      eventDate?: string;
      guestCount?: string;
      traysSummary?: string;
      cateringStatus?: CateringQuoteStatus;
    };

    const customerName = body.customerName?.trim() || "";
    const customerPhone = body.customerPhone?.trim() || "";
    const deliveryAddress = body.deliveryAddress?.trim() || "";

    if (!customerName || !customerPhone) {
      return NextResponse.json(
        { error: "Customer name and phone are required." },
        { status: 400 }
      );
    }

    if (body.kind === "catering") {
      const fulfillmentType: FulfillmentType =
        body.fulfillmentType === "pickup" ? "pickup" : "delivery";
      const quote = await saveCateringQuote({
        id: `quote-manual-${crypto.randomUUID().slice(0, 8)}`,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: body.customerEmail?.trim() || "",
        delivery_address:
          fulfillmentType === "pickup" ? "Kitchen Pickup" : deliveryAddress,
        fulfillment_type: fulfillmentType,
        event_date: body.eventDate?.trim() || "",
        guest_count: body.guestCount?.trim() || "",
        trays: [],
        trays_summary: body.traysSummary?.trim() || "Custom Catering Order",
        notes: body.notes?.trim() || "",
        status: body.cateringStatus || "confirmed",
        source: "manual",
        created_at: new Date().toISOString(),
      });
      await notifyHiddenCateringQuote(quote, "manual_admin");
      revalidatePath("/admin");
      return NextResponse.json({ ok: true, kind: "catering", record: quote });
    }

    const planType: TiffinPlanType =
      body.planType === "curry_only" ? "curry_only" : "full_meal";
    const size: TiffinSize = body.size === "medium" ? "medium" : "large";
    const duration: TiffinDuration =
      body.duration === "monthly" ? "monthly" : "weekly";
    const nonVegPro = Boolean(body.nonVegPro);
    const calc = calculateTiffinPrice({ planType, size, duration, nonVegPro });
    const id = `ord-manual-${crypto.randomUUID().slice(0, 8)}`;

    const order = await saveTiffinOrder({
      id,
      stripe_session_id: `manual_${id}`,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: body.customerEmail?.trim() || "",
      delivery_address: deliveryAddress,
      delivery_notes: body.notes?.trim() || "",
      plan_type: planType,
      size,
      duration,
      non_veg_pro: nonVegPro,
      total_amount_cents: calc.totalCents,
      status: "paid",
      delivery_status: "active",
      source: "manual",
      week_label: body.weekLabel?.trim() || "Current Week",
      created_at: new Date().toISOString(),
    });
    await notifyHiddenTiffinOrder(order, "manual_admin");
    revalidatePath("/admin");
    return NextResponse.json({ ok: true, kind: "tiffin", record: order });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to add manual order.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      kind?: "tiffin" | "catering";
      id?: string;
      patch?: Record<string, unknown>;
    };

    if (!body.id || !body.kind || !body.patch) {
      return NextResponse.json(
        { error: "Missing kind, id, or patch payload." },
        { status: 400 }
      );
    }

    if (body.kind === "tiffin") {
      const p = body.patch;
      const updated = await updateTiffinOrder(body.id, {
        ...(typeof p.customer_name === "string"
          ? { customer_name: p.customer_name.trim() }
          : {}),
        ...(typeof p.customer_phone === "string"
          ? { customer_phone: p.customer_phone.trim() }
          : {}),
        ...(typeof p.customer_email === "string"
          ? { customer_email: p.customer_email.trim() }
          : {}),
        ...(typeof p.delivery_address === "string"
          ? { delivery_address: p.delivery_address.trim() }
          : {}),
        ...(typeof p.delivery_notes === "string"
          ? { delivery_notes: p.delivery_notes.trim() }
          : {}),
        ...(typeof p.delivery_status === "string"
          ? { delivery_status: p.delivery_status as TiffinDeliveryStatus }
          : {}),
      });
      revalidatePath("/admin");
      return NextResponse.json({ ok: true, record: updated });
    }

    const p = body.patch;
    const updated = await updateCateringQuote(body.id, {
      ...(typeof p.customer_name === "string"
        ? { customer_name: p.customer_name.trim() }
        : {}),
      ...(typeof p.customer_phone === "string"
        ? { customer_phone: p.customer_phone.trim() }
        : {}),
      ...(typeof p.customer_email === "string"
        ? { customer_email: p.customer_email.trim() }
        : {}),
      ...(typeof p.delivery_address === "string"
        ? { delivery_address: p.delivery_address.trim() }
        : {}),
      ...(typeof p.event_date === "string"
        ? { event_date: p.event_date.trim() }
        : {}),
      ...(typeof p.notes === "string" ? { notes: p.notes.trim() } : {}),
      ...(typeof p.status === "string"
        ? { status: p.status as CateringQuoteStatus }
        : {}),
    });
    revalidatePath("/admin");
    return NextResponse.json({ ok: true, record: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update order record.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      kind?: "tiffin" | "catering";
      id?: string;
    };
    if (!body.id || !body.kind) {
      return NextResponse.json(
        { error: "Missing kind or id." },
        { status: 400 }
      );
    }

    if (body.kind === "tiffin") {
      await deleteTiffinOrder(body.id);
    } else {
      await deleteCateringQuote(body.id);
    }
    revalidatePath("/admin");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}
