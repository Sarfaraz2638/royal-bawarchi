import { CustomerPortal } from "@/components/CustomerPortal";
import type { PortalTab } from "@/components/Navbar";
import { getLivePortalData } from "@/lib/data-store";
import { isStripeConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [data, params] = await Promise.all([getLivePortalData(), searchParams]);
  const initialTab: PortalTab =
    params.tab === "catering" ? "catering" : "tiffin";

  return (
    <CustomerPortal
      data={data}
      stripeLiveMode={isStripeConfigured()}
      initialTab={initialTab}
    />
  );
}
