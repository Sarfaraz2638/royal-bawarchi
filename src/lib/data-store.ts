import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { get as blobGet, put as blobPut } from "@vercel/blob";
import { INITIAL_STORE_SNAPSHOT } from "./seed-data";
import {
  isSupabaseConfigured,
  SUPABASE_STORAGE_BUCKET,
} from "./supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "./supabase/server";
import type {
  CateringItem,
  CateringQuoteRecord,
  CustomerReview,
  KitchenSettings,
  MediaAsset,
  PreparationVideo,
  StoreSnapshot,
  TiffinItem,
  TiffinOrderRecord,
  TiffinWeek,
} from "./types";
import { getDynamicDeliveryWeek } from "./week-dates";

const IS_VERCEL = Boolean(process.env.VERCEL);
const BLOB_STORE_PATH = "state/rb-store-v1.enc";
const LOCAL_STORE_PATH = IS_VERCEL
  ? path.join("/tmp", "royal-bawarchi", "local-store.json")
  : path.join(process.cwd(), "data", "local-store.json");

export function isVercelBlobConfigured(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return Boolean(token && token.length > 16);
}

function getFallbackStorageMode(): "blob" | "local" {
  return isVercelBlobConfigured() ? "blob" : "local";
}

function deriveBlobEncryptionKey(): Buffer {
  const secret =
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
    process.env.LOCAL_SESSION_SECRET ||
    "royal-bawarchi-blob-key";
  return crypto
    .createHash("sha256")
    .update(`${secret}|royal-bawarchi-state-v1`)
    .digest();
}

function encryptSnapshotPayload(snapshot: StoreSnapshot): string {
  const key = deriveBlobEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(snapshot), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  });
}

function decryptSnapshotPayload(raw: string): Partial<StoreSnapshot> | null {
  try {
    const parsed = JSON.parse(raw) as {
      v?: number;
      iv?: string;
      tag?: string;
      data?: string;
    };
    if (parsed.v === 1 && parsed.iv && parsed.tag && parsed.data) {
      const key = deriveBlobEncryptionKey();
      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(parsed.iv, "base64")
      );
      decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(parsed.data, "base64")),
        decipher.final(),
      ]);
      return JSON.parse(decrypted.toString("utf8")) as Partial<StoreSnapshot>;
    }
    return parsed as Partial<StoreSnapshot>;
  } catch (err) {
    console.error("[Royal Bawarchi] Failed decrypting cloud store blob:", err);
    return null;
  }
}

function mergeWithFallback(parsed: Partial<StoreSnapshot>): StoreSnapshot {
  const fallback = cloneInitialStore();
  return {
    week: parsed.week ?? fallback.week,
    tiffinItems: parsed.tiffinItems ?? fallback.tiffinItems,
    cateringItems: parsed.cateringItems ?? fallback.cateringItems,
    mediaAssets: parsed.mediaAssets ?? fallback.mediaAssets,
    orders: parsed.orders ?? fallback.orders,
    cateringQuotes: parsed.cateringQuotes ?? fallback.cateringQuotes,
    kitchenSettings: {
      ...fallback.kitchenSettings,
      ...(parsed.kitchenSettings ?? {}),
    },
    preparationVideos: parsed.preparationVideos ?? fallback.preparationVideos,
    customerReviews: parsed.customerReviews ?? fallback.customerReviews,
  };
}

export function getLocalUploadsDir(): string {
  return IS_VERCEL
    ? path.join("/tmp", "royal-bawarchi", "uploads")
    : path.join(process.cwd(), "public", "uploads");
}

function cloneInitialStore(): StoreSnapshot {
  return JSON.parse(JSON.stringify(INITIAL_STORE_SNAPSHOT)) as StoreSnapshot;
}

async function readLocalStore(): Promise<StoreSnapshot> {
  // Tier 2: Permanent AES-256-GCM Encrypted Vercel Blob Cloud Storage
  if (isVercelBlobConfigured()) {
    try {
      const result = await blobGet(BLOB_STORE_PATH, {
        access: "public",
        useCache: false,
      });
      if (result && result.statusCode === 200 && result.stream) {
        const raw = await new Response(result.stream).text();
        const parsed = decryptSnapshotPayload(raw);
        if (parsed) {
          return mergeWithFallback(parsed);
        }
      }

      // First boot on an empty Blob store: seed cleanly from INITIAL_STORE_SNAPSHOT
      const fresh = cloneInitialStore();
      try {
        await writeLocalStore(fresh);
      } catch (seedErr) {
        console.error(
          "[Royal Bawarchi] Failed seeding initial Vercel Blob store:",
          seedErr
        );
      }
      return fresh;
    } catch (err) {
      console.error(
        "[Royal Bawarchi] Vercel Blob read error (serving snapshot):",
        err
      );
      return cloneInitialStore();
    }
  }

  // Tier 3: Local dev filesystem fallback
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    return mergeWithFallback(parsed);
  } catch {
    const fresh = cloneInitialStore();
    try {
      await writeLocalStore(fresh);
    } catch {
      // Safe no-op if filesystem is read-only; serve in-memory initial snapshot
    }
    return fresh;
  }
}

async function writeLocalStore(snapshot: StoreSnapshot): Promise<void> {
  if (isVercelBlobConfigured()) {
    const encryptedBody = encryptSnapshotPayload(snapshot);
    await blobPut(BLOB_STORE_PATH, encryptedBody, {
      access: "public",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/octet-stream",
      cacheControlMaxAge: 0,
    });
    return;
  }

  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(snapshot, null, 2),
    "utf8"
  );
}

async function getWriteSupabaseClient() {
  const service = createSupabaseServiceClient();
  if (service) return service;
  return await createSupabaseServerClient();
}

export interface LivePortalData {
  week: TiffinWeek;
  tuesdayItems: TiffinItem[];
  fridayItems: TiffinItem[];
  catalogItems: TiffinItem[];
  allTiffinItems: TiffinItem[];
  cateringItems: CateringItem[];
  mediaAssets: MediaAsset[];
  preparationVideos: PreparationVideo[];
  customerReviews: CustomerReview[];
  interacEmail: string;
  storageMode: "supabase" | "blob" | "local";
}

export interface AdminOperationsData {
  tiffinOrders: TiffinOrderRecord[];
  cateringQuotes: CateringQuoteRecord[];
  kitchenSettings: KitchenSettings;
  storageMode: "supabase" | "blob" | "local";
}

function resolveWeekDates(week: TiffinWeek): TiffinWeek {
  const autoMode = week.auto_week_dates !== false;
  if (!autoMode) {
    return { ...week, auto_week_dates: false };
  }
  const dynamic = getDynamicDeliveryWeek();
  return {
    ...week,
    auto_week_dates: true,
    week_label: dynamic.week_label,
    tuesday_label: dynamic.tuesday_label,
    friday_label: dynamic.friday_label,
  };
}

function shapePortalData(
  snapshot: Pick<
    StoreSnapshot,
    | "week"
    | "tiffinItems"
    | "cateringItems"
    | "mediaAssets"
    | "preparationVideos"
    | "customerReviews"
  > & { kitchenSettings?: Partial<KitchenSettings> },
  storageMode: "supabase" | "blob" | "local"
): LivePortalData {
  const sortedTiffin = [...snapshot.tiffinItems].sort(
    (a, b) => a.slot_order - b.slot_order
  );
  const tuesdayItems = sortedTiffin
    .filter((i) => i.delivery_day === "tuesday" && i.is_active)
    .slice(0, 3);
  const fridayItems = sortedTiffin
    .filter((i) => i.delivery_day === "friday" && i.is_active)
    .slice(0, 3);
  const catalogItems = sortedTiffin.filter(
    (i) => i.delivery_day === "catalog" || !i.is_active
  );
  const cateringItems = [...snapshot.cateringItems].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const preparationVideos = [...snapshot.preparationVideos].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const customerReviews = [...snapshot.customerReviews].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const interacEmail =
    snapshot.kitchenSettings?.interac_email?.trim() ||
    INITIAL_STORE_SNAPSHOT.kitchenSettings.interac_email;

  return {
    week: resolveWeekDates(snapshot.week),
    tuesdayItems,
    fridayItems,
    catalogItems,
    allTiffinItems: sortedTiffin,
    cateringItems,
    mediaAssets: snapshot.mediaAssets,
    preparationVideos,
    customerReviews,
    interacEmail,
    storageMode,
  };
}

export async function getLivePortalData(): Promise<LivePortalData> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      try {
        const [
          weekRes,
          tiffinRes,
          cateringRes,
          mediaRes,
          videosRes,
          reviewsRes,
          settingsRes,
        ] = await Promise.all([
            supabase
              .from("tiffin_weeks")
              .select("*")
              .eq("id", "active-week")
              .maybeSingle(),
            supabase
              .from("tiffin_items")
              .select("*")
              .order("slot_order", { ascending: true }),
            supabase
              .from("catering_items")
              .select("*")
              .order("sort_order", { ascending: true }),
            supabase
              .from("media_assets")
              .select("*")
              .order("created_at", { ascending: false }),
            supabase
              .from("preparation_videos")
              .select("*")
              .order("sort_order", { ascending: true }),
            supabase
              .from("customer_reviews")
              .select("*")
              .order("sort_order", { ascending: true }),
            supabase
              .from("kitchen_settings")
              .select("*")
              .eq("id", "default")
              .maybeSingle(),
          ]);

        if (
          !weekRes.error &&
          !tiffinRes.error &&
          !cateringRes.error &&
          !mediaRes.error &&
          (tiffinRes.data?.length || cateringRes.data?.length)
        ) {
          const fallback = cloneInitialStore();
          return shapePortalData(
            {
              week: (weekRes.data as TiffinWeek | null) ?? fallback.week,
              tiffinItems:
                (tiffinRes.data as TiffinItem[]) ?? fallback.tiffinItems,
              cateringItems:
                (cateringRes.data as CateringItem[]) ?? fallback.cateringItems,
              mediaAssets:
                (mediaRes.data as MediaAsset[]) ?? fallback.mediaAssets,
              preparationVideos:
                !videosRes.error && videosRes.data?.length
                  ? (videosRes.data as PreparationVideo[])
                  : fallback.preparationVideos,
              customerReviews:
                !reviewsRes.error && reviewsRes.data
                  ? (reviewsRes.data as CustomerReview[])
                  : fallback.customerReviews,
              kitchenSettings:
                !settingsRes.error && settingsRes.data
                  ? (settingsRes.data as KitchenSettings)
                  : fallback.kitchenSettings,
            },
            "supabase"
          );
        }
      } catch (err) {
        console.error(
          "[Royal Bawarchi] Supabase query failed, falling back to local store:",
          err
        );
      }
    }
  }

  const local = await readLocalStore();
  return shapePortalData(local, getFallbackStorageMode());
}

export async function getAdminOperationsData(): Promise<AdminOperationsData> {
  const fallback = cloneInitialStore();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      try {
        const [ordersRes, quotesRes, settingsRes] = await Promise.all([
          supabase
            .from("tiffin_orders")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("catering_quotes")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("kitchen_settings")
            .select("*")
            .eq("id", "default")
            .maybeSingle(),
        ]);

        if (!ordersRes.error && !quotesRes.error) {
          return {
            tiffinOrders: (ordersRes.data as TiffinOrderRecord[]) ?? [],
            cateringQuotes: (quotesRes.data as CateringQuoteRecord[]) ?? [],
            kitchenSettings:
              (settingsRes.data as KitchenSettings | null) ??
              fallback.kitchenSettings,
            storageMode: "supabase",
          };
        }
      } catch (err) {
        console.error(
          "[Royal Bawarchi] Supabase operations query failed, using local fallback:",
          err
        );
      }
    }
  }

  const local = await readLocalStore();
  return {
    tiffinOrders: [...local.orders].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    ),
    cateringQuotes: [...local.cateringQuotes].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    ),
    kitchenSettings: local.kitchenSettings,
    storageMode: getFallbackStorageMode(),
  };
}

export async function publishTiffinMenu(payload: {
  week: Partial<TiffinWeek>;
  items: TiffinItem[];
}): Promise<LivePortalData> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const dynamic = getDynamicDeliveryWeek();
      const autoMode = payload.week.auto_week_dates !== false;
      const weekRecord: TiffinWeek = {
        id: "active-week",
        week_label: autoMode
          ? dynamic.week_label
          : payload.week.week_label || dynamic.week_label,
        tuesday_label: autoMode
          ? dynamic.tuesday_label
          : payload.week.tuesday_label || dynamic.tuesday_label,
        friday_label: autoMode
          ? dynamic.friday_label
          : payload.week.friday_label || dynamic.friday_label,
        announcement: payload.week.announcement || "",
        auto_week_dates: autoMode,
        is_published: true,
        updated_at: now,
      };

      const { error: weekErr } = await supabase
        .from("tiffin_weeks")
        .upsert(weekRecord, { onConflict: "id" });
      if (weekErr) throw new Error(weekErr.message);

      const cleanedItems = payload.items.map((item, idx) => ({
        id: item.id || `tiffin-${crypto.randomUUID().slice(0, 8)}`,
        name: item.name.trim(),
        accompaniment: item.accompaniment.trim() || "+ Rice / Naan",
        description: item.description.trim(),
        category: item.category,
        is_popular: Boolean(item.is_popular),
        delivery_day: item.delivery_day,
        slot_order: Number.isFinite(item.slot_order) ? item.slot_order : idx + 1,
        is_active: item.delivery_day !== "catalog",
        image_url: item.image_url,
        media_asset_id: item.media_asset_id ?? null,
        updated_at: now,
      }));

      const { data: existingRows } = await supabase
        .from("tiffin_items")
        .select("id");
      const keepIds = new Set(cleanedItems.map((i) => i.id));
      const deleteIds = (existingRows ?? [])
        .map((r: { id: string }) => r.id)
        .filter((id: string) => !keepIds.has(id));
      if (deleteIds.length > 0) {
        await supabase.from("tiffin_items").delete().in("id", deleteIds);
      }

      if (cleanedItems.length > 0) {
        const { error: itemsErr } = await supabase
          .from("tiffin_items")
          .upsert(cleanedItems, { onConflict: "id" });
        if (itemsErr) throw new Error(itemsErr.message);
      }

      return await getLivePortalData();
    }
  }

  const local = await readLocalStore();
  local.week = {
    ...local.week,
    ...payload.week,
    id: "active-week",
    is_published: true,
    updated_at: now,
  };
  local.tiffinItems = payload.items.map((item, idx) => ({
    ...item,
    id: item.id || `tiffin-${crypto.randomUUID().slice(0, 8)}`,
    name: item.name.trim(),
    accompaniment: item.accompaniment.trim() || "+ Rice / Naan",
    description: item.description.trim(),
    slot_order: Number.isFinite(item.slot_order) ? item.slot_order : idx + 1,
    is_active: item.delivery_day !== "catalog",
    updated_at: now,
  }));
  await writeLocalStore(local);
  return shapePortalData(local, getFallbackStorageMode());
}

export async function publishCateringMenu(
  items: CateringItem[]
): Promise<LivePortalData> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const cleaned = items.map((item, idx) => ({
        id: item.id || `cat-${crypto.randomUUID().slice(0, 8)}`,
        name: item.name.trim(),
        description: item.description.trim(),
        category: item.category.trim() || "Signature Trays",
        dietary: item.dietary || "non-veg",
        serves_small: item.serves_small.trim() || "Serves 10–12",
        serves_medium: item.serves_medium.trim() || "Serves 20–25",
        serves_large: item.serves_large.trim() || "Serves 35–45",
        is_popular: Boolean(item.is_popular),
        is_available: Boolean(item.is_available),
        sort_order: idx + 1,
        image_url: item.image_url,
        media_asset_id: item.media_asset_id ?? null,
        updated_at: now,
      }));

      const { data: existingRows } = await supabase
        .from("catering_items")
        .select("id");
      const keepIds = new Set(cleaned.map((i) => i.id));
      const deleteIds = (existingRows ?? [])
        .map((r: { id: string }) => r.id)
        .filter((id: string) => !keepIds.has(id));
      if (deleteIds.length > 0) {
        await supabase.from("catering_items").delete().in("id", deleteIds);
      }

      if (cleaned.length > 0) {
        const { error } = await supabase
          .from("catering_items")
          .upsert(cleaned, { onConflict: "id" });
        if (error) throw new Error(error.message);
      }

      return await getLivePortalData();
    }
  }

  const local = await readLocalStore();
  local.cateringItems = items.map((item, idx) => ({
    ...item,
    id: item.id || `cat-${crypto.randomUUID().slice(0, 8)}`,
    name: item.name.trim(),
    description: item.description.trim(),
    category: item.category.trim() || "Signature Trays",
    sort_order: idx + 1,
    updated_at: now,
  }));
  await writeLocalStore(local);
  return shapePortalData(local, getFallbackStorageMode());
}

export async function publishShowcase(payload: {
  videos?: PreparationVideo[];
  reviews?: CustomerReview[];
}): Promise<LivePortalData> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      if (payload.videos) {
        const cleanedVideos = payload.videos.map((v, idx) => ({
          id: v.id || `vid-${crypto.randomUUID().slice(0, 8)}`,
          title: v.title.trim() || "Kitchen Preparation",
          caption: v.caption.trim(),
          video_url: v.video_url.trim(),
          poster_url: (v.poster_url || "").trim(),
          duration_label: (v.duration_label || "").trim(),
          is_active: Boolean(v.is_active),
          sort_order: idx + 1,
          created_at: v.created_at || now,
          updated_at: now,
        }));

        const { data: existing } = await supabase
          .from("preparation_videos")
          .select("id");
        const keep = new Set(cleanedVideos.map((v) => v.id));
        const toDelete = (existing ?? [])
          .map((r: { id: string }) => r.id)
          .filter((id: string) => !keep.has(id));
        if (toDelete.length > 0) {
          await supabase.from("preparation_videos").delete().in("id", toDelete);
        }
        if (cleanedVideos.length > 0) {
          const { error } = await supabase
            .from("preparation_videos")
            .upsert(cleanedVideos, { onConflict: "id" });
          if (error) throw new Error(error.message);
        }
      }

      if (payload.reviews) {
        const cleanedReviews = payload.reviews.map((r, idx) => ({
          id: r.id || `rev-${crypto.randomUUID().slice(0, 8)}`,
          customer_name: r.customer_name.trim(),
          caption: r.caption.trim(),
          image_url: (r.image_url || "").trim(),
          media_asset_id: r.media_asset_id ?? null,
          rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
          service_type: r.service_type?.trim() || "Tiffin & Catering",
          source: r.source === "admin" ? "admin" : "website",
          is_active: Boolean(r.is_active),
          sort_order: idx + 1,
          created_at: r.created_at || now,
          updated_at: now,
        }));

        const { data: existing } = await supabase
          .from("customer_reviews")
          .select("id");
        const keep = new Set(cleanedReviews.map((r) => r.id));
        const toDelete = (existing ?? [])
          .map((row: { id: string }) => row.id)
          .filter((id: string) => !keep.has(id));
        if (toDelete.length > 0) {
          await supabase.from("customer_reviews").delete().in("id", toDelete);
        }
        if (cleanedReviews.length > 0) {
          const { error } = await supabase
            .from("customer_reviews")
            .upsert(cleanedReviews, { onConflict: "id" });
          if (error) throw new Error(error.message);
        }
      }

      return await getLivePortalData();
    }
  }

  const local = await readLocalStore();
  if (payload.videos) {
    local.preparationVideos = payload.videos.map((v, idx) => ({
      ...v,
      id: v.id || `vid-${crypto.randomUUID().slice(0, 8)}`,
      title: v.title.trim() || "Kitchen Preparation",
      caption: v.caption.trim(),
      video_url: v.video_url.trim(),
      poster_url: (v.poster_url || "").trim(),
      duration_label: (v.duration_label || "").trim(),
      sort_order: idx + 1,
      created_at: v.created_at || now,
      updated_at: now,
    }));
  }
  if (payload.reviews) {
    local.customerReviews = payload.reviews.map((r, idx) => ({
      ...r,
      id: r.id || `rev-${crypto.randomUUID().slice(0, 8)}`,
      customer_name: r.customer_name.trim(),
      caption: r.caption.trim(),
      image_url: (r.image_url || "").trim(),
      rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
      service_type: r.service_type?.trim() || "Tiffin & Catering",
      source: r.source === "admin" ? "admin" : "website",
      sort_order: idx + 1,
      created_at: r.created_at || now,
      updated_at: now,
    }));
  }
  await writeLocalStore(local);
  return shapePortalData(local, getFallbackStorageMode());
}

export async function addCustomerReview(
  review: CustomerReview
): Promise<CustomerReview> {
  const now = new Date().toISOString();
  const normalized: CustomerReview = {
    ...review,
    id: review.id || `rev-web-${crypto.randomUUID().slice(0, 10)}`,
    customer_name: review.customer_name.trim(),
    caption: review.caption.trim(),
    image_url: (review.image_url || "").trim(),
    media_asset_id: review.media_asset_id ?? null,
    rating: Math.min(5, Math.max(1, Number(review.rating) || 5)),
    service_type: review.service_type?.trim() || "Tiffin & Catering",
    source: review.source || "website",
    is_active: true,
    sort_order: 0,
    created_at: review.created_at || now,
    updated_at: now,
  };

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("customer_reviews")
        .insert(normalized);
      if (!error) return normalized;
      console.error("[Royal Bawarchi] Failed saving customer review to Supabase:", error);
    }
  }

  const local = await readLocalStore();
  const updated = [normalized, ...(local.customerReviews ?? [])].map(
    (item, idx) => ({
      ...item,
      sort_order: idx + 1,
    })
  );
  local.customerReviews = updated;
  await writeLocalStore(local);
  return updated[0];
}

export async function listMediaAssets(): Promise<MediaAsset[]> {
  const data = await getLivePortalData();
  return data.mediaAssets;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function inferExtension(mimeType: string, originalName: string): string {
  const fromName = path.extname(originalName).toLowerCase();
  if (
    [".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm", ".mov"].includes(
      fromName
    )
  ) {
    return fromName;
  }
  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
    case "video/mp4":
      return ".mp4";
    case "video/webm":
      return ".webm";
    case "video/quicktime":
      return ".mov";
    default:
      return ".jpg";
  }
}

export async function uploadMediaAsset(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  label?: string;
  category?: MediaAsset["category"];
}): Promise<MediaAsset> {
  const isImage = ALLOWED_IMAGE_TYPES.has(params.mimeType);
  const isVideo = ALLOWED_VIDEO_TYPES.has(params.mimeType);
  if (!isImage && !isVideo) {
    throw new Error(
      "Unsupported file type. Upload a JPG, PNG, WebP, GIF image or MP4/WebM/MOV video."
    );
  }
  const maxBytes = isVideo ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
  if (params.buffer.byteLength > maxBytes) {
    throw new Error(
      isVideo
        ? "Video file is too large. Maximum size is 25 MB."
        : "Image file is too large. Maximum size is 10 MB."
    );
  }

  const ext = inferExtension(params.mimeType, params.originalName);
  const base =
    sanitizeFilename(
      path.basename(params.originalName, path.extname(params.originalName))
    ) || "dish";
  const uniqueId = crypto.randomUUID().slice(0, 8);
  const filename = `${Date.now()}-${base}-${uniqueId}${ext}`;
  const storagePath = `uploads/${filename}`;
  const displayName =
    params.label?.trim() ||
    path
      .basename(params.originalName, path.extname(params.originalName))
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error: uploadError } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(storagePath, params.buffer, {
          contentType: params.mimeType,
          upsert: false,
        });
      if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      const { data: pubData } = supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      const asset: MediaAsset = {
        id: `media-${uniqueId}`,
        name: displayName,
        url: pubData.publicUrl,
        storage_path: storagePath,
        mime_type: params.mimeType,
        size_bytes: params.buffer.byteLength,
        category: params.category || "general",
        created_at: now,
      };

      const { error: dbErr } = await supabase
        .from("media_assets")
        .insert(asset);
      if (dbErr) {
        throw new Error(`Failed to record media asset: ${dbErr.message}`);
      }
      return asset;
    }
  }

  if (isVercelBlobConfigured()) {
    const uploaded = await blobPut(storagePath, params.buffer, {
      access: "public",
      addRandomSuffix: false,
      contentType: params.mimeType,
    });

    const asset: MediaAsset = {
      id: `media-${uniqueId}`,
      name: displayName,
      url: uploaded.url,
      storage_path: storagePath,
      mime_type: params.mimeType,
      size_bytes: params.buffer.byteLength,
      category: params.category || "general",
      created_at: now,
    };

    const local = await readLocalStore();
    local.mediaAssets = [asset, ...local.mediaAssets];
    await writeLocalStore(local);
    return asset;
  }

  const uploadsDir = getLocalUploadsDir();
  await fs.mkdir(uploadsDir, { recursive: true });
  const targetFile = path.join(uploadsDir, filename);
  await fs.writeFile(targetFile, params.buffer);

  const asset: MediaAsset = {
    id: `media-${uniqueId}`,
    name: displayName,
    url: `/api/uploads/${filename}`,
    storage_path: storagePath,
    mime_type: params.mimeType,
    size_bytes: params.buffer.byteLength,
    category: params.category || "general",
    created_at: now,
  };

  const local = await readLocalStore();
  local.mediaAssets = [asset, ...local.mediaAssets];
  await writeLocalStore(local);
  return asset;
}

export async function saveTiffinOrder(
  order: TiffinOrderRecord
): Promise<TiffinOrderRecord> {
  const normalized: TiffinOrderRecord = {
    ...order,
    delivery_status: order.delivery_status || "active",
    source: order.source || "web",
  };

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("tiffin_orders")
        .upsert(normalized, { onConflict: "stripe_session_id" });
      if (error) {
        console.error("[Royal Bawarchi] Failed saving order to Supabase:", error);
      } else {
        return normalized;
      }
    }
  }

  const local = await readLocalStore();
  const idx = local.orders.findIndex(
    (o) =>
      o.id === normalized.id ||
      o.stripe_session_id === normalized.stripe_session_id
  );
  if (idx >= 0) {
    local.orders[idx] = normalized;
  } else {
    local.orders = [normalized, ...local.orders];
  }
  await writeLocalStore(local);
  return normalized;
}

export async function updateTiffinOrder(
  id: string,
  patch: Partial<
    Pick<
      TiffinOrderRecord,
      | "customer_name"
      | "customer_phone"
      | "customer_email"
      | "delivery_address"
      | "delivery_notes"
      | "status"
      | "delivery_status"
    >
  >
): Promise<TiffinOrderRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("tiffin_orders")
        .update(patch)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (!error && data) return data as TiffinOrderRecord;
    }
  }

  const local = await readLocalStore();
  const idx = local.orders.findIndex((o) => o.id === id);
  if (idx < 0) return null;
  local.orders[idx] = { ...local.orders[idx], ...patch };
  await writeLocalStore(local);
  return local.orders[idx];
}

export async function deleteTiffinOrder(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      await supabase.from("tiffin_orders").delete().eq("id", id);
      return;
    }
  }

  const local = await readLocalStore();
  local.orders = local.orders.filter((o) => o.id !== id);
  await writeLocalStore(local);
}

export async function getTiffinOrderBySessionId(
  sessionId: string
): Promise<TiffinOrderRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("tiffin_orders")
        .select("*")
        .eq("stripe_session_id", sessionId)
        .maybeSingle();
      if (data) return data as TiffinOrderRecord;
    }
  }

  const local = await readLocalStore();
  return local.orders.find((o) => o.stripe_session_id === sessionId) ?? null;
}

export async function saveCateringQuote(
  quote: CateringQuoteRecord
): Promise<CateringQuoteRecord> {
  const normalized: CateringQuoteRecord = {
    ...quote,
    id: quote.id || `quote-${crypto.randomUUID().slice(0, 10)}`,
    status: quote.status || "quoted",
    source: quote.source || "web",
    created_at: quote.created_at || new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("catering_quotes")
        .upsert(normalized, { onConflict: "id" });
      if (error) {
        console.error(
          "[Royal Bawarchi] Failed saving catering quote to Supabase:",
          error
        );
      } else {
        return normalized;
      }
    }
  }

  const local = await readLocalStore();
  const idx = local.cateringQuotes.findIndex((q) => q.id === normalized.id);
  if (idx >= 0) {
    local.cateringQuotes[idx] = normalized;
  } else {
    local.cateringQuotes = [normalized, ...local.cateringQuotes];
  }
  await writeLocalStore(local);
  return normalized;
}

export async function updateCateringQuote(
  id: string,
  patch: Partial<
    Pick<
      CateringQuoteRecord,
      | "customer_name"
      | "customer_phone"
      | "customer_email"
      | "delivery_address"
      | "fulfillment_type"
      | "event_date"
      | "guest_count"
      | "notes"
      | "status"
    >
  >
): Promise<CateringQuoteRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("catering_quotes")
        .update(patch)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (!error && data) return data as CateringQuoteRecord;
    }
  }

  const local = await readLocalStore();
  const idx = local.cateringQuotes.findIndex((q) => q.id === id);
  if (idx < 0) return null;
  local.cateringQuotes[idx] = { ...local.cateringQuotes[idx], ...patch };
  await writeLocalStore(local);
  return local.cateringQuotes[idx];
}

export async function deleteCateringQuote(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      await supabase.from("catering_quotes").delete().eq("id", id);
      return;
    }
  }

  const local = await readLocalStore();
  local.cateringQuotes = local.cateringQuotes.filter((q) => q.id !== id);
  await writeLocalStore(local);
}

export async function saveKitchenSettings(
  settings: Partial<KitchenSettings>
): Promise<KitchenSettings> {
  const now = new Date().toISOString();
  const nextSettings: KitchenSettings = {
    id: "default",
    kitchen_origin_address: (settings.kitchen_origin_address || "").trim(),
    driver_whatsapp_number: (settings.driver_whatsapp_number || "").trim(),
    interac_email:
      (settings.interac_email || "").trim() ||
      INITIAL_STORE_SNAPSHOT.kitchenSettings.interac_email,
    updated_at: now,
  };

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("kitchen_settings")
        .upsert(nextSettings, { onConflict: "id" });
      if (!error) return nextSettings;
    }
  }

  const local = await readLocalStore();
  local.kitchenSettings = nextSettings;
  await writeLocalStore(local);
  return nextSettings;
}
