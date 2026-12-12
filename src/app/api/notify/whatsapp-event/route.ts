import { NextResponse } from "next/server";
import {
  notifyHiddenQuickAction,
  type HiddenQuickEvent,
} from "@/lib/hidden-notifier";

const ALLOWED_EVENTS = new Set<HiddenQuickEvent>([
  "healthy_meals_waitlist",
  "share_review",
  "direct_whatsapp",
]);

// Lightweight per-instance throttle to prevent spam on quick-click telemetry
const lastEventAt = new Map<string, number>();

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      event?: string;
    };

    if (!body.event || !ALLOWED_EVENTS.has(body.event as HiddenQuickEvent)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const event = body.event as HiddenQuickEvent;
    const now = Date.now();
    const prev = lastEventAt.get(event) || 0;
    if (now - prev >= 15_000) {
      lastEventAt.set(event, now);
      await notifyHiddenQuickAction(event);
    }

    // Never expose any hidden recipient details in the HTTP response
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
