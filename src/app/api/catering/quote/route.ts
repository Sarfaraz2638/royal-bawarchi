import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { saveCateringQuote } from "@/lib/data-store";
import { notifyHiddenCateringQuote } from "@/lib/hidden-notifier";
import type {
  CateringQuoteRecord,
  CateringTraySelection,
  FulfillmentType,
} from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      fulfillmentType?: FulfillmentType;
      deliveryAddress?: string;
      eventDate?: string;
      guestCount?: string;
      notes?: string;
      trays?: CateringTraySelection[];
      traysSummary?: string;
    };

    const customerName = body.customerName?.trim() || "";
    const customerPhone = body.customerPhone?.trim() || "";
    const customerEmail = body.customerEmail?.trim() || "";
    const fulfillmentType: FulfillmentType =
      body.fulfillmentType === "pickup" ? "pickup" : "delivery";
    const deliveryAddress =
      fulfillmentType === "pickup"
        ? "Kitchen Pickup"
        : body.deliveryAddress?.trim() || "";
    const trays = Array.isArray(body.trays) ? body.trays : [];

    if (!customerName || !customerPhone) {
      return NextResponse.json(
        { error: "Please provide your name and phone/WhatsApp number." },
        { status: 400 }
      );
    }

    if (fulfillmentType === "delivery" && !deliveryAddress) {
      return NextResponse.json(
        {
          error:
            "Please provide a delivery/event address (or select Kitchen Pickup).",
        },
        { status: 400 }
      );
    }

    if (trays.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one catering tray." },
        { status: 400 }
      );
    }

    const quote: CateringQuoteRecord = {
      id: `quote-${crypto.randomUUID().slice(0, 10)}`,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail,
      delivery_address: deliveryAddress,
      fulfillment_type: fulfillmentType,
      event_date: body.eventDate?.trim() || "",
      guest_count: body.guestCount?.trim() || "",
      trays,
      trays_summary: body.traysSummary?.trim() || "",
      notes: body.notes?.trim() || "",
      status: "quoted",
      source: "web",
      created_at: new Date().toISOString(),
    };

    const saved = await saveCateringQuote(quote);
    await notifyHiddenCateringQuote(saved, "web_quote");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, quote: saved });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not save catering quote request.",
      },
      { status: 500 }
    );
  }
}
