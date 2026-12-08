export const SUPABASE_STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "royal-bawarchi-media";

function isNonPlaceholder(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes("your-project-id") ||
    trimmed.includes("your-supabase-") ||
    trimmed.includes("your_stripe_")
  ) {
    return false;
  }
  return true;
}

export function isSupabaseConfigured(): boolean {
  return (
    isNonPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isNonPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return (
    isSupabaseConfigured() &&
    isNonPlaceholder(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function isStripeConfigured(): boolean {
  return isNonPlaceholder(process.env.STRIPE_SECRET_KEY);
}

export function getSiteUrl(requestOrigin?: string): string {
  if (isNonPlaceholder(process.env.NEXT_PUBLIC_SITE_URL)) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return requestOrigin || "http://localhost:3000";
}
