import Link from "next/link";
import { CheckoutSuccessClient } from "@/components/CheckoutSuccessClient";
import {
  getLivePortalData,
  getTiffinOrderBySessionId,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; order_id?: string }>;
}) {
  const params = await searchParams;
  const referenceId = params.session_id || params.order_id;

  if (!referenceId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          No Tiffin Order Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-600">
          Please configure your Tiffin plan first to complete your Interac
          e-Transfer and WhatsApp confirmation.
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

  const [order, portal] = await Promise.all([
    getTiffinOrderBySessionId(referenceId),
    getLivePortalData(),
  ]);

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          Order Receipt Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-600">
          We couldn&apos;t locate reference{" "}
          <code className="font-mono">{referenceId}</code>. If you sent an
          Interac e-Transfer, please message us on WhatsApp at +1 (437) 365-3933.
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

  return (
    <CheckoutSuccessClient
      order={order}
      interacEmail={portal.interacEmail}
    />
  );
}
