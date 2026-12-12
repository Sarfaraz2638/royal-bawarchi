#!/usr/bin/env node
/**
 * One-Time Bulk Seed Script for Royal Bawarchi
 * -----------------------------------------------------------------------------
 * 1. Scans local food images/videos in the workspace:
 *      - ./logo.jpeg (brand crest)
 *      - ./menu items/* (original Royal Bawarchi menu flyers & any assets added here)
 *      - ./public/images/seed/* (high-resolution studio dish photography)
 * 2. Ensures the Supabase Storage bucket (`royal-bawarchi-media`) exists & is public.
 * 3. Bulk-uploads every local image/video into Supabase Storage.
 * 4. Seeds `media_assets`, `tiffin_weeks`, `tiffin_items`, and `catering_items`
 *    pointing directly to the uploaded Supabase public URLs.
 *
 * Usage:
 *   npm run seed            (uploads to Supabase & seeds Postgres)
 *   npm run seed -- --dry-run   (lists discovered assets without uploading)
 */

import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const DRY_RUN = process.argv.includes("--dry-run");
const BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "royal-bawarchi-media";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function toTitle(filename) {
  return path
    .basename(filename, path.extname(filename))
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function discoverLocalAssets() {
  const root = process.cwd();
  const discovered = [];

  const scanSources = [
    {
      dir: root,
      singleFiles: ["logo.jpeg", "logo.png", "hero.mp4", "hero.webm"],
      storagePrefix: "brand",
      category: "brand",
    },
    {
      dir: path.join(root, "menu items"),
      storagePrefix: "flyers",
      category: "flyer",
    },
    {
      dir: path.join(root, "public", "images", "chef"),
      storagePrefix: "chef",
      category: "brand",
    },
    {
      dir: path.join(root, "public", "images", "heritage"),
      storagePrefix: "heritage",
      category: "hero",
    },
    {
      dir: path.join(root, "public", "images", "videos"),
      storagePrefix: "video-posters",
      category: "general",
    },
    {
      dir: path.join(root, "public", "videos"),
      storagePrefix: "videos",
      category: "video",
    },
    {
      dir: path.join(root, "public", "images", "seed"),
      storagePrefix: "seed",
      category: "tiffin",
    },
  ];

  const categoryOverrides = {
    "hero-feast.jpg": "hero",
    "chicken-dum-biryani.jpg": "catering",
    "mutton-dum-biryani.jpg": "catering",
    "mutton-marag.jpg": "catering",
    "double-ka-meetha.jpg": "catering",
    "healthy-meals-preview.jpg": "general",
  };

  for (const source of scanSources) {
    try {
      const entries = source.singleFiles
        ? source.singleFiles
        : await fs.readdir(source.dir);

      for (const entry of entries) {
        const fullPath = path.join(source.dir, entry);
        let stat;
        try {
          stat = await fs.stat(fullPath);
        } catch {
          continue;
        }
        if (!stat.isFile()) continue;

        const ext = path.extname(entry).toLowerCase();
        const mimeType = MIME_BY_EXT[ext];
        if (!mimeType) continue;

        const cleanName = slugify(entry);
        const storagePath = `${source.storagePrefix}/${cleanName}`;
        const category = categoryOverrides[entry] || source.category;

        discovered.push({
          key: entry,
          id: `media-${slugify(storagePath).replace(/\./g, "-")}`,
          name:
            entry === "logo.jpeg"
              ? "Royal Bawarchi Crest Logo"
              : toTitle(entry),
          fullPath,
          storagePath,
          mimeType,
          sizeBytes: stat.size,
          category,
        });
      }
    } catch {
      // Directory doesn't exist; skip cleanly
    }
  }

  return discovered;
}

async function main() {
  console.log("\n=== Royal Bawarchi Cloud Media & Menu Seeder ===\n");

  const assets = await discoverLocalAssets();
  if (assets.length === 0) {
    console.error("No local media assets found to seed.");
    process.exit(1);
  }

  console.log(`Discovered ${assets.length} local asset(s):`);
  for (const a of assets) {
    console.log(
      `  • [${a.category.padEnd(8)}] ${a.storagePath} (${Math.round(a.sizeBytes / 1024)} KB)`
    );
  }

  if (DRY_RUN) {
    console.log("\nDry run complete. No files were uploaded.");
    return;
  }

  if (
    !SUPABASE_URL ||
    !SERVICE_ROLE_KEY ||
    SUPABASE_URL.includes("your-project-id") ||
    SERVICE_ROLE_KEY.includes("your-supabase-")
  ) {
    console.error(
      "\nMissing Supabase credentials! Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."
    );
    console.error(
      "Tip: Run `npm run seed -- --dry-run` to preview discovered assets locally."
    );
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Ensure storage bucket exists
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = (buckets || []).some((b) => b.id === BUCKET);
  if (!bucketExists) {
    console.log(`\nCreating public storage bucket "${BUCKET}"...`);
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 15 * 1024 * 1024,
    });
    if (error) {
      throw new Error(`Could not create bucket: ${error.message}`);
    }
  } else {
    console.log(`\nUsing existing storage bucket "${BUCKET}".`);
  }

  // 2. Upload all assets & collect public URLs
  const uploadedByKey = new Map();
  const mediaRows = [];

  for (const asset of assets) {
    const fileBuffer = await fs.readFile(asset.fullPath);
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(asset.storagePath, fileBuffer, {
        contentType: asset.mimeType,
        upsert: true,
      });

    if (uploadErr) {
      console.error(`  ✗ Failed ${asset.storagePath}: ${uploadErr.message}`);
      continue;
    }

    const { data: pub } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(asset.storagePath);

    const row = {
      id: asset.id,
      name: asset.name,
      url: pub.publicUrl,
      storage_path: asset.storagePath,
      mime_type: asset.mimeType,
      size_bytes: asset.sizeBytes,
      category: asset.category,
    };
    uploadedByKey.set(asset.key, row);
    mediaRows.push(row);
    console.log(`  ✓ Uploaded ${asset.storagePath}`);
  }

  // 3. Upsert media_assets table
  if (mediaRows.length > 0) {
    const { error: mediaDbErr } = await supabase
      .from("media_assets")
      .upsert(mediaRows, { onConflict: "storage_path" });
    if (mediaDbErr) {
      throw new Error(`media_assets upsert failed: ${mediaDbErr.message}`);
    }
    console.log(`\nSynced ${mediaRows.length} rows into public.media_assets.`);
  }

  const urlFor = (filename) =>
    uploadedByKey.get(filename)?.url || `/images/seed/${filename}`;
  const idFor = (filename) => uploadedByKey.get(filename)?.id || null;

  // 4. Seed active weekly tiffin metadata (auto_week_dates enabled so dates stay dynamic)
  const { error: weekErr } = await supabase.from("tiffin_weeks").upsert(
    {
      id: "active-week",
      week_label: "Auto Weekly Schedule",
      tuesday_label: "Tuesday Delivery • Weekdays",
      friday_label: "Friday Delivery • Weekends",
      announcement:
        "6 fresh Nawabi curries every week — 3 delivered Tuesday, 3 delivered Friday. 100% Halal.",
      auto_week_dates: true,
      is_published: true,
    },
    { onConflict: "id" }
  );
  if (weekErr) throw new Error(`tiffin_weeks seed failed: ${weekErr.message}`);

  // 5. Seed initial Tiffin items (3 Tuesday + 3 Friday + Catalog)
  const tiffinSeed = [
    {
      id: "tiffin-fish-curry",
      name: "Fish Curry (Boneless)",
      accompaniment: "+ Fresh Naan",
      description:
        "Tender boneless fillets gently simmered in tangy Hyderabadi tamarind, roasted sesame, and heirloom tomato gravy.",
      category: "non-veg",
      is_popular: true,
      delivery_day: "tuesday",
      slot_order: 1,
      is_active: true,
      image_url: urlFor("fish-curry.jpg"),
      media_asset_id: idFor("fish-curry.jpg"),
    },
    {
      id: "tiffin-chicken-mehkhaliya",
      name: "Chicken Mehkhaliya",
      accompaniment: "+ Basmati Rice",
      description:
        "Slow-braised royal Hyderabadi chicken in caramelized onion, whole garam masala, and slow-roasted spice reduction.",
      category: "non-veg",
      is_popular: false,
      delivery_day: "tuesday",
      slot_order: 2,
      is_active: true,
      image_url: urlFor("chicken-mehkhaliya.jpg"),
      media_asset_id: idFor("chicken-mehkhaliya.jpg"),
    },
    {
      id: "tiffin-palak-dal",
      name: "Palak Dal",
      accompaniment: "+ Basmati Rice",
      description:
        "Velvety yellow lentils folded with baby spinach and finished with sizzling garlic, cumin, and dried red chili ghee tadka.",
      category: "veg",
      is_popular: false,
      delivery_day: "tuesday",
      slot_order: 3,
      is_active: true,
      image_url: urlFor("palak-dal.jpg"),
      media_asset_id: idFor("palak-dal.jpg"),
    },
    {
      id: "tiffin-chicken-haleem",
      name: "Chicken Haleem",
      accompaniment: "+ Crispy Birista & Lime",
      description:
        "Our crown jewel — slow-pounded wheat, lentils, and tender chicken finished with pure ghee, golden birista, cashews, and fresh mint.",
      category: "non-veg",
      is_popular: true,
      delivery_day: "friday",
      slot_order: 1,
      is_active: true,
      image_url: urlFor("chicken-haleem.jpg"),
      media_asset_id: idFor("chicken-haleem.jpg"),
    },
    {
      id: "tiffin-chicken-tikka-masala",
      name: "Chicken Tikka Masala",
      accompaniment: "+ Zeera Rice",
      description:
        "Char-grilled tandoori chicken tikka simmered in a rich, silky spiced tomato-cream sauce paired with aromatic cumin rice.",
      category: "non-veg",
      is_popular: true,
      delivery_day: "friday",
      slot_order: 2,
      is_active: true,
      image_url: urlFor("chicken-tikka-masala.jpg"),
      media_asset_id: idFor("chicken-tikka-masala.jpg"),
    },
    {
      id: "tiffin-dahi-ki-kadi",
      name: "Dahi Ki Kadi",
      accompaniment: "+ Zeera Rice",
      description:
        "Traditional Hyderabadi spiced yogurt curry simmered with crispy besan pakoras, fresh curry leaves, and mustard seed tempering.",
      category: "veg",
      is_popular: false,
      delivery_day: "friday",
      slot_order: 3,
      is_active: true,
      image_url: urlFor("dahi-ki-kadi.jpg"),
      media_asset_id: idFor("dahi-ki-kadi.jpg"),
    },
    {
      id: "tiffin-mutton-marag",
      name: "Mutton Marag",
      accompaniment: "+ Fresh Naan",
      description:
        "Silky royal Hyderabadi bone-in mutton stew enriched with toasted almond-cashew paste, saffron, and delicate whole spices.",
      category: "non-veg",
      is_popular: true,
      delivery_day: "catalog",
      slot_order: 10,
      is_active: false,
      image_url: urlFor("mutton-marag.jpg"),
      media_asset_id: idFor("mutton-marag.jpg"),
    },
  ];

  const { error: tiffinErr } = await supabase
    .from("tiffin_items")
    .upsert(tiffinSeed, { onConflict: "id" });
  if (tiffinErr) throw new Error(`tiffin_items seed failed: ${tiffinErr.message}`);

  // 6. Seed Catering items
  const cateringSeed = [
    {
      id: "cat-chicken-biryani",
      name: "Hyderabadi Chicken Dum Biryani",
      description:
        "Authentic Kachay Gosht style aromatic long-grain basmati rice layered with marinated chicken, saffron milk, mint, and crispy birista. Served with raita & mirchi ka salan.",
      category: "Royal Biryanis",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–45",
      is_popular: true,
      is_available: true,
      sort_order: 1,
      image_url: urlFor("chicken-dum-biryani.jpg"),
      media_asset_id: idFor("chicken-dum-biryani.jpg"),
    },
    {
      id: "cat-mutton-biryani",
      name: "Royal Mutton Dum Biryani",
      description:
        "Succulent tender goat slow-cooked under sealed dum with aged basmati rice, saffron strands, rose water, and caramelized onions.",
      category: "Royal Biryanis",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–45",
      is_popular: true,
      is_available: true,
      sort_order: 2,
      image_url: urlFor("mutton-dum-biryani.jpg"),
      media_asset_id: idFor("mutton-dum-biryani.jpg"),
    },
    {
      id: "cat-royal-haleem",
      name: "Signature Hyderabadi Haleem",
      description:
        "Slow-cooked for 8+ hours to silky perfection with cracked wheat, lentils, tender meat, pure desi ghee, fried onions, cashews, and fresh lemon wedges.",
      category: "Nawabi Specialties",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–40",
      is_popular: true,
      is_available: true,
      sort_order: 3,
      image_url: urlFor("chicken-haleem.jpg"),
      media_asset_id: idFor("chicken-haleem.jpg"),
    },
    {
      id: "cat-mutton-marag",
      name: "Nawabi Mutton Marag",
      description:
        "A wedding-banquet classic — aromatic, creamy cashew-almond and saffron bone-in mutton stew crafted for unforgettable starter service.",
      category: "Nawabi Specialties",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–40",
      is_popular: false,
      is_available: true,
      sort_order: 4,
      image_url: urlFor("mutton-marag.jpg"),
      media_asset_id: idFor("mutton-marag.jpg"),
    },
    {
      id: "cat-chicken-tikka-masala",
      name: "Chicken Tikka Masala",
      description:
        "Crowd-favorite charred tandoori chicken simmered in rich velvety spiced tomato-butter masala. Pairs effortlessly with naan or zeera rice.",
      category: "Signature Curries",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–40",
      is_popular: true,
      is_available: true,
      sort_order: 5,
      image_url: urlFor("chicken-tikka-masala.jpg"),
      media_asset_id: idFor("chicken-tikka-masala.jpg"),
    },
    {
      id: "cat-double-ka-meetha",
      name: "Shahi Double Ka Meetha",
      description:
        "Decadent royal Hyderabadi saffron bread pudding soaked in cardamom syrup, layered with thick rabri, pistachios, almonds, and rose petals.",
      category: "Royal Desserts",
      dietary: "veg",
      serves_small: "Serves 12–15",
      serves_medium: "Serves 25–30",
      serves_large: "Serves 45–55",
      is_popular: true,
      is_available: true,
      sort_order: 6,
      image_url: urlFor("double-ka-meetha.jpg"),
      media_asset_id: idFor("double-ka-meetha.jpg"),
    },
  ];

  const { error: catErr } = await supabase
    .from("catering_items")
    .upsert(cateringSeed, { onConflict: "id" });
  if (catErr) throw new Error(`catering_items seed failed: ${catErr.message}`);

  // 7. Seed Kitchen Preparation Videos
  const videoUrlFor = (filename) =>
    uploadedByKey.get(filename)?.url || `/videos/${filename}`;
  const videoSeed = [
    {
      id: "vid-royal-curry-simmer",
      title: "Slow-Simmered Nawabi Curry",
      caption:
        "Fresh cream & hand-chopped coriander swirled over a steaming degchi of rich royal chicken curry.",
      video_url: videoUrlFor("royal-curry-simmer.mp4"),
      poster_url: urlFor("poster-curry-simmer.jpg"),
      duration_label: "0:21",
      is_active: true,
      sort_order: 1,
    },
    {
      id: "vid-dum-biryani-layering",
      title: "Hyderabadi Dum Biryani",
      caption:
        "Fluffy long-grain basmati rice lifted fresh from the cauldron and layered hot over spiced biryani masala.",
      video_url: videoUrlFor("dum-biryani-layering.mp4"),
      poster_url: urlFor("poster-biryani-dum.jpg"),
      duration_label: "0:12",
      is_active: true,
      sort_order: 2,
    },
    {
      id: "vid-fresh-tiffin-prep",
      title: "Fresh Tiffin Lineup",
      caption:
        "Every Tuesday & Friday container packed steaming hot, sealed fresh, and inspected before dispatch.",
      video_url: videoUrlFor("fresh-tiffin-prep.mp4"),
      poster_url: urlFor("poster-tiffin-lineup.jpg"),
      duration_label: "0:16",
      is_active: true,
      sort_order: 3,
    },
  ];
  const { error: vidErr } = await supabase
    .from("preparation_videos")
    .upsert(videoSeed, { onConflict: "id" });
  if (vidErr) {
    console.warn("preparation_videos seed skipped:", vidErr.message);
  }

  console.log(
    `\nDone! Seeded ${tiffinSeed.length} tiffin dishes, ${cateringSeed.length} catering items, and ${videoSeed.length} preparation videos with cloud storage URLs.\n`
  );
}

main().catch((err) => {
  console.error("\nSeed script failed:", err.message || err);
  process.exit(1);
});
