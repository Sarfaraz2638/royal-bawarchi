-- =============================================================================
-- Royal Bawarchi - Supabase Postgres Schema, Storage Bucket & RLS Policies
-- Run this script in the Supabase SQL Editor (safe & idempotent to re-run).
-- =============================================================================

-- 1. Media Assets Table (Media Library synced with Supabase Storage)
create table if not exists public.media_assets (
  id text primary key,
  name text not null,
  url text not null,
  storage_path text not null unique,
  mime_type text not null default 'image/png',
  size_bytes bigint not null default 0,
  category text not null default 'general'
    check (category in ('tiffin', 'catering', 'hero', 'brand', 'flyer', 'video', 'review', 'general')),
  created_at timestamptz not null default now()
);

-- 2. Active Weekly Tiffin Metadata
create table if not exists public.tiffin_weeks (
  id text primary key default 'active-week',
  week_label text not null,
  tuesday_label text not null default 'Tuesday Delivery • Weekdays',
  friday_label text not null default 'Friday Delivery • Weekends',
  announcement text not null default '',
  auto_week_dates boolean not null default true,
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.tiffin_weeks
  add column if not exists auto_week_dates boolean not null default true;

-- 3. Tiffin Dishes & Weekly Assignments (3 Tuesday + 3 Friday + Catalog)
create table if not exists public.tiffin_items (
  id text primary key,
  name text not null,
  accompaniment text not null default '+ Rice / Naan',
  description text not null default '',
  category text not null default 'non-veg'
    check (category in ('non-veg', 'veg')),
  is_popular boolean not null default false,
  delivery_day text not null default 'catalog'
    check (delivery_day in ('tuesday', 'friday', 'catalog')),
  slot_order integer not null default 0,
  is_active boolean not null default true,
  image_url text not null,
  media_asset_id text references public.media_assets(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 4. Catering Offerings (Quote-based trays, no public prices)
create table if not exists public.catering_items (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null default 'Signature Trays',
  dietary text not null default 'non-veg'
    check (dietary in ('non-veg', 'veg')),
  serves_small text not null default 'Serves 10–12',
  serves_medium text not null default 'Serves 20–25',
  serves_large text not null default 'Serves 35–45',
  is_popular boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  image_url text not null,
  media_asset_id text references public.media_assets(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 5. Tiffin Orders (Stripe Checkout & Manual Admin Orders)
create table if not exists public.tiffin_orders (
  id text primary key,
  stripe_session_id text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  delivery_address text not null,
  delivery_notes text default '',
  plan_type text not null check (plan_type in ('full_meal', 'curry_only')),
  size text not null check (size in ('medium', 'large')),
  duration text not null check (duration in ('weekly', 'monthly')),
  non_veg_pro boolean not null default false,
  total_amount_cents integer not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'demo_paid')),
  delivery_status text not null default 'active' check (delivery_status in ('active', 'paused', 'delivered', 'cancelled')),
  source text not null default 'web' check (source in ('web', 'manual')),
  week_label text not null default '',
  created_at timestamptz not null default now()
);

alter table public.tiffin_orders
  add column if not exists delivery_status text not null default 'active';
alter table public.tiffin_orders
  add column if not exists source text not null default 'web';

-- 6. Catering WhatsApp Quote Requests (Captured before WhatsApp redirect)
create table if not exists public.catering_quotes (
  id text primary key,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  delivery_address text not null default '',
  fulfillment_type text not null default 'delivery' check (fulfillment_type in ('delivery', 'pickup')),
  event_date text not null default '',
  guest_count text not null default '',
  trays jsonb not null default '[]'::jsonb,
  trays_summary text not null default '',
  notes text not null default '',
  status text not null default 'quoted' check (status in ('quoted', 'confirmed', 'delivered', 'cancelled')),
  source text not null default 'web' check (source in ('web', 'manual')),
  created_at timestamptz not null default now()
);

-- 7. Kitchen Dispatch & Payment Settings (Interac e-Transfer Email, Route Origin & Driver WhatsApp)
create table if not exists public.kitchen_settings (
  id text primary key default 'default',
  kitchen_origin_address text not null default '',
  driver_whatsapp_number text not null default '',
  interac_email text not null default 'ahmedkhanmohammed6@gmail.com',
  updated_at timestamptz not null default now()
);

alter table public.kitchen_settings
  add column if not exists interac_email text not null default 'ahmedkhanmohammed6@gmail.com';

-- 8. Kitchen Preparation Videos (Admin-managed showcase reels)
create table if not exists public.preparation_videos (
  id text primary key,
  title text not null,
  caption text not null default '',
  video_url text not null,
  poster_url text not null default '',
  duration_label text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.preparation_videos
  add column if not exists poster_url text not null default '';
alter table public.preparation_videos
  add column if not exists duration_label text not null default '';

-- 9. Customer Reviews (Direct website reviews & admin screenshots)
create table if not exists public.customer_reviews (
  id text primary key,
  customer_name text not null default '',
  caption text not null default '',
  image_url text not null default '',
  media_asset_id text references public.media_assets(id) on delete set null,
  rating integer not null default 5 check (rating >= 1 and rating <= 5),
  service_type text not null default 'Tiffin & Catering',
  source text not null default 'website' check (source in ('website', 'admin')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_reviews
  alter column image_url set default '';
alter table public.customer_reviews
  add column if not exists service_type text not null default 'Tiffin & Catering';
alter table public.customer_reviews
  add column if not exists source text not null default 'website';

-- Indexes for fast queries
create index if not exists idx_tiffin_items_day_order on public.tiffin_items (delivery_day, slot_order);
create index if not exists idx_catering_items_available_order on public.catering_items (is_available, sort_order);
create index if not exists idx_media_assets_created on public.media_assets (created_at desc);
create index if not exists idx_tiffin_orders_created on public.tiffin_orders (created_at desc);
create index if not exists idx_catering_quotes_created on public.catering_quotes (created_at desc);
create index if not exists idx_preparation_videos_order on public.preparation_videos (sort_order);
create index if not exists idx_customer_reviews_order on public.customer_reviews (sort_order);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.media_assets enable row level security;
alter table public.tiffin_weeks enable row level security;
alter table public.tiffin_items enable row level security;
alter table public.catering_items enable row level security;
alter table public.tiffin_orders enable row level security;
alter table public.catering_quotes enable row level security;
alter table public.kitchen_settings enable row level security;
alter table public.preparation_videos enable row level security;
alter table public.customer_reviews enable row level security;

-- Public read access for storefront menus, videos, reviews & media
drop policy if exists "Public can read media_assets" on public.media_assets;
create policy "Public can read media_assets"
  on public.media_assets for select using (true);

drop policy if exists "Public can read tiffin_weeks" on public.tiffin_weeks;
create policy "Public can read tiffin_weeks"
  on public.tiffin_weeks for select using (true);

drop policy if exists "Public can read tiffin_items" on public.tiffin_items;
create policy "Public can read tiffin_items"
  on public.tiffin_items for select using (true);

drop policy if exists "Public can read catering_items" on public.catering_items;
create policy "Public can read catering_items"
  on public.catering_items for select using (true);

drop policy if exists "Public can read preparation_videos" on public.preparation_videos;
create policy "Public can read preparation_videos"
  on public.preparation_videos for select using (true);

drop policy if exists "Public can read customer_reviews" on public.customer_reviews;
create policy "Public can read customer_reviews"
  on public.customer_reviews for select using (true);

drop policy if exists "Public can read kitchen_settings" on public.kitchen_settings;
create policy "Public can read kitchen_settings"
  on public.kitchen_settings for select using (true);

-- Public can submit catering quote requests & direct reviews from storefront
drop policy if exists "Public can submit catering_quotes" on public.catering_quotes;
create policy "Public can submit catering_quotes"
  on public.catering_quotes for insert with check (true);

drop policy if exists "Public can submit customer_reviews" on public.customer_reviews;
create policy "Public can submit customer_reviews"
  on public.customer_reviews for insert with check (true);

-- Authenticated Admin full write/read access
drop policy if exists "Authenticated admin manages media_assets" on public.media_assets;
create policy "Authenticated admin manages media_assets"
  on public.media_assets for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages tiffin_weeks" on public.tiffin_weeks;
create policy "Authenticated admin manages tiffin_weeks"
  on public.tiffin_weeks for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages tiffin_items" on public.tiffin_items;
create policy "Authenticated admin manages tiffin_items"
  on public.tiffin_items for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages catering_items" on public.catering_items;
create policy "Authenticated admin manages catering_items"
  on public.catering_items for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages tiffin_orders" on public.tiffin_orders;
create policy "Authenticated admin manages tiffin_orders"
  on public.tiffin_orders for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages catering_quotes" on public.catering_quotes;
create policy "Authenticated admin manages catering_quotes"
  on public.catering_quotes for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages kitchen_settings" on public.kitchen_settings;
create policy "Authenticated admin manages kitchen_settings"
  on public.kitchen_settings for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages preparation_videos" on public.preparation_videos;
create policy "Authenticated admin manages preparation_videos"
  on public.preparation_videos for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated admin manages customer_reviews" on public.customer_reviews;
create policy "Authenticated admin manages customer_reviews"
  on public.customer_reviews for all to authenticated using (true) with check (true);

-- =============================================================================
-- Storage Bucket Setup (`royal-bawarchi-media`)
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'royal-bawarchi-media',
  'royal-bawarchi-media',
  true,
  52428800, -- 50 MB (supports HD kitchen videos & photos)
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set public = true,
    file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

drop policy if exists "Public read royal-bawarchi-media" on storage.objects;
create policy "Public read royal-bawarchi-media"
  on storage.objects for select
  using (bucket_id = 'royal-bawarchi-media');

drop policy if exists "Authenticated write royal-bawarchi-media" on storage.objects;
create policy "Authenticated write royal-bawarchi-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'royal-bawarchi-media');

drop policy if exists "Authenticated update royal-bawarchi-media" on storage.objects;
create policy "Authenticated update royal-bawarchi-media"
  on storage.objects for update to authenticated
  using (bucket_id = 'royal-bawarchi-media');

drop policy if exists "Authenticated delete royal-bawarchi-media" on storage.objects;
create policy "Authenticated delete royal-bawarchi-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'royal-bawarchi-media');
