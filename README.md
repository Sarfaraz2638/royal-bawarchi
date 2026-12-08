# Royal Bawarchi — Tiffin & Catering Web App

A mobile-first, Uber Eats-inspired Next.js App Router web application for **Royal Bawarchi**, supporting both weekly/monthly **Tiffin Subscriptions** (Stripe Checkout + WhatsApp confirmation) and quote-based **Event Tray Catering** (direct WhatsApp quote builder), backed by an authenticated **Kitchen Admin Portal** with a Dual-Action Media Picker.

## Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + `next/font` (`Plus Jakarta Sans` & `Playfair Display`)
- **Media Optimization:** `next/image` configured for local & Supabase Storage URLs
- **Database, Auth & Storage:** Supabase (Postgres, Email/Password Auth, Cloud Storage Bucket `royal-bawarchi-media`) — with an automatic local preview fallback when `.env.local` keys are not yet configured
- **Payments:** Stripe Checkout (Tiffin plans only) + WhatsApp API (`https://wa.me/14373653933`)
- **Hosting:** Vercel (GitHub CI/CD ready)

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Customer Portal:** `http://localhost:3000`
- **Admin Portal:** `http://localhost:3000/admin`
  - Without Supabase configured, the app runs in **Local Preview Mode** (default demo credentials: `admin@royalbawarchi.com` / `RoyalBawarchi2026!`). Menu publishes and image uploads persist locally to `data/local-store.json` and `public/uploads/`.

---

## Production Setup (Supabase + Stripe)

### 1. Create a Supabase Project
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates tables: `media_assets`, `tiffin_weeks`, `tiffin_items`, `catering_items`, `tiffin_orders`
   - Configures Row Level Security (RLS) policies
   - Creates the public `royal-bawarchi-media` storage bucket
3. Go to **Authentication → Users → Add User** and create your admin email & password account.

### 2. Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your keys:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY` & `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-domain.vercel.app`)
- `NEXT_PUBLIC_WHATSAPP_NUMBER=14373653933`

### 3. Run the One-Time Media & Menu Seed Script
Bulk-uploads your local workspace assets (`logo.jpeg`, `menu items/*`, and `public/images/seed/*`) into Supabase Storage and seeds the initial weekly tiffin menu & catering catalog:

```bash
# Optional: preview discovered assets first
npm run seed:dry

# Upload all local media to Supabase Storage & seed Postgres
npm run seed
```

---

## Deploying to GitHub & Vercel (Free Tier)

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial Royal Bawarchi Tiffin & Catering platform"
git branch -M main
git remote add origin https://github.com/<your-username>/royal-bawarchi.git
git push -u origin main
```

### Step 2: Import into Vercel
1. Visit [vercel.com/new](https://vercel.com/new) and import your `royal-bawarchi` GitHub repository.
2. Vercel automatically detects **Next.js**. Keep the default build command (`next build`).
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET` = `royal-bawarchi-media`
   - `STRIPE_SECRET_KEY`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - `STRIPE_WEBHOOK_SECRET` (optional, if configuring Stripe webhooks to `https://<your-vercel-domain>/api/webhooks/stripe`)
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-vercel-domain>`
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` = `14373653933`
4. Click **Deploy**. Every subsequent `git push` to `main` automatically deploys to production.
