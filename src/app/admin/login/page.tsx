import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAdminSession, getDemoAdminCredentials } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const supabaseAuth = isSupabaseConfigured();
  const demo = !supabaseAuth ? getDemoAdminCredentials() : null;

  return (
    <AdminLoginForm
      isSupabaseAuth={supabaseAuth}
      demoEmail={demo?.email}
      demoPassword={demo?.password}
    />
  );
}
