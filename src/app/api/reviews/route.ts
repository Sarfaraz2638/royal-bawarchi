import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { addCustomerReview } from "@/lib/data-store";
import { notifyHiddenCustomerReview } from "@/lib/hidden-notifier";
import type { CustomerReview } from "@/lib/types";

const VALID_SERVICES = new Set([
  "Tiffin Service",
  "Catering",
  "Dum Biryani & Haleem",
  "Tiffin & Catering",
]);

const recentSubmissions = new Map<string, number>();

function cleanText(raw: string, maxLen: number): string {
  return raw
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "anonymous";
    const now = Date.now();
    const last = recentSubmissions.get(ip) || 0;
    if (now - last < 8_000) {
      return NextResponse.json(
        { error: "Please wait a few seconds before submitting another review." },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      customerName?: string;
      comment?: string;
      rating?: number;
      serviceType?: string;
    };

    const customerName = cleanText(body.customerName || "", 60);
    const comment = cleanText(body.comment || "", 500);
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
    const serviceType =
      body.serviceType && VALID_SERVICES.has(body.serviceType)
        ? body.serviceType
        : "Tiffin & Catering";

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (comment.length < 5) {
      return NextResponse.json(
        { error: "Please write a short review (at least 5 characters)." },
        { status: 400 }
      );
    }

    recentSubmissions.set(ip, now);

    const review: CustomerReview = {
      id: `rev-web-${crypto.randomUUID().slice(0, 10)}`,
      customer_name: customerName,
      caption: comment,
      image_url: "",
      rating,
      service_type: serviceType,
      source: "website",
      is_active: true,
      sort_order: 0,
      created_at: new Date().toISOString(),
    };

    const saved = await addCustomerReview(review);
    await notifyHiddenCustomerReview(saved);

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, review: saved });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not submit your review right now.",
      },
      { status: 500 }
    );
  }
}
