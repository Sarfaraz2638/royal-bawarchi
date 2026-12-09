import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getAdminSession } from "@/lib/auth";
import { getAdminOperationsData, getLivePortalData } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [data, operations] = await Promise.all([
    getLivePortalData(),
    getAdminOperationsData(),
  ]);

  return (
    <AdminDashboard
      initialData={data}
      initialOperations={operations}
      session={session}
    />
  );
}
