import Link from "next/link";
import Stripe from "stripe";
import { CheckoutSuccessClient } from "@/components/CheckoutSuccessClient";
import { getTiffinOrderBySessionId, saveTiffinOrder } from "@/lib/data-store";
import { notifyHiddenTiffinOrder } from "@/lib/hidden-notifier";
import { isStripeConfigured } from "@/lib/supabase/config";
import type {
  TiffinDuration,
  TiffinOrderRecord,
  TiffinPlanType,
  TiffinSize,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; demo?: string }>;
}) {
  const params = await searchParams;
  const sessionId = params.session_id;

  if (!sessionId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          No Checkout Session Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-600">
          Please configure your Tiffin plan first to proceed to payment and
          WhatsApp confirmation.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-navy-900 px-6 py-3 text-sm font-bold text-white"
        >
          Return to Royal Bawarchi
        </Link>
      </div>
    );
  }

  let order: TiffinOrderRecord | null = await getTiffinOrderBySessionId(
    sessionId
  );

  // Verify live Stripe Checkout session when Stripe is configured and not demo
  if (isStripeConfigured() && !sessionId.startsWith("cs_demo_")) {
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status === "paid") {
        const m = session.metadata || {};
        order = {
          id: order?.id || m.order_id || `ord-${session.id.slice(-8)}`,
          stripe_session_id: session.id,
          customer_name: order?.customer_name || m.customer_name || "Customer",
          customer_phone: order?.customer_phone || m.customer_phone || "",
          customer_email:
            order?.customer_email || session.customer_email || "",
          delivery_address:
            order?.delivery_address || m.delivery_address || "",
          delivery_notes: order?.delivery_notes || m.delivery_notes || "",
          plan_type:
            order?.plan_type || (m.plan_type as TiffinPlanType) || "full_meal",
          size: order?.size || (m.size as TiffinSize) || "large",
          duration:
            order?.duration || (m.duration as TiffinDuration) || "weekly",
          non_veg_pro: order?.non_veg_pro ?? m.non_veg_pro === "true",
          total_amount_cents:
            session.amount_total ?? order?.total_amount_cents ?? 0,
          status: "paid",
          week_label: order?.week_label || m.week_label || "This Week's Menu",
          created_at: order?.created_at || new Date().toISOString(),
        };
        await saveTiffinOrder(order);
        await notifyHiddenTiffinOrder(order, "stripe_paid");
      }
    } catch (err) {
      console.error("[Royal Bawarchi] Failed verifying Stripe session:", err);
    }
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          Order Receipt Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-600">
          We couldn&apos;t locate payment reference{" "}
          <code className="font-mono">{sessionId}</code>. If you completed
          payment, please message us on WhatsApp at +1 437-365-3933.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-navy-900 px-6 py-3 text-sm font-bold text-white"
        >
          Return to Menu
        </Link>
      </div>
    );
  }

  return <CheckoutSuccessClient order={order} />;
}
