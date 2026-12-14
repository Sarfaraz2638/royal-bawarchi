import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getLivePortalData, saveTiffinOrder } from "@/lib/data-store";
import { notifyHiddenTiffinOrder } from "@/lib/hidden-notifier";
import { calculateTiffinPrice } from "@/lib/pricing";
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
      interacReference?: string;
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

    const calculated = calculateTiffinPrice({
      planType: body.planType,
      size: body.size,
      duration: body.duration,
      nonVegPro,
    });

    const portal = await getLivePortalData();
    const orderId = `ord-${crypto.randomUUID().slice(0, 10)}`;
    const customRef = body.interacReference?.trim();
    const referenceId =
      customRef ||
      `INTERAC-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

    const orderRecord: TiffinOrderRecord = {
      id: orderId,
      stripe_session_id: referenceId,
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
      status: "interac_pending",
      delivery_status: "active",
      source: "web",
      week_label: weekLabel,
      created_at: new Date().toISOString(),
    };

    await saveTiffinOrder(orderRecord);
    await notifyHiddenTiffinOrder(orderRecord, "interac_order", portal.interacEmail);
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      orderId,
      referenceId,
      interacEmail: portal.interacEmail,
      url: `/checkout/success?session_id=${encodeURIComponent(referenceId)}`,
    });
  } catch (err) {
    console.error("[Royal Bawarchi] Interac tiffin order error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not confirm your tiffin order right now.",
      },
      { status: 500 }
    );
  }
}
