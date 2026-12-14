import { CustomerPortal } from "@/components/CustomerPortal";
import type { PortalTab } from "@/components/Navbar";
import { getAdminSession, isGuestAccessGranted } from "@/lib/auth";
import { getLivePortalData } from "@/lib/data-store";
import { isStripeConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; canceled?: string }>;
}) {
  const [data, params, adminSession, guestGranted] = await Promise.all([
    getLivePortalData(),
    searchParams,
    getAdminSession(),
    isGuestAccessGranted(),
  ]);

  const initialTab: PortalTab =
    params.tab === "catering" ? "catering" : "tiffin";

  const isAdmin = Boolean(adminSession);
  const initialHasAccess =
    isAdmin || guestGranted || params.canceled === "1";

  return (
    <CustomerPortal
      data={data}
      stripeLiveMode={isStripeConfigured()}
      initialTab={initialTab}
      isAdmin={isAdmin}
      initialHasAccess={initialHasAccess}
    />
  );
}
