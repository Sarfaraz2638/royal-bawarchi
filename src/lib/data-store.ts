import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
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
  MediaAsset,
  StoreSnapshot,
  TiffinItem,
  TiffinOrderRecord,
  TiffinWeek,
} from "./types";

const IS_VERCEL = Boolean(process.env.VERCEL);
const LOCAL_STORE_PATH = IS_VERCEL
  ? path.join("/tmp", "royal-bawarchi", "local-store.json")
  : path.join(process.cwd(), "data", "local-store.json");

export function getLocalUploadsDir(): string {
  return IS_VERCEL
    ? path.join("/tmp", "royal-bawarchi", "uploads")
    : path.join(process.cwd(), "public", "uploads");
}

function cloneInitialStore(): StoreSnapshot {
  return JSON.parse(JSON.stringify(INITIAL_STORE_SNAPSHOT)) as StoreSnapshot;
}

async function readLocalStore(): Promise<StoreSnapshot> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    const fallback = cloneInitialStore();
    return {
      week: parsed.week ?? fallback.week,
      tiffinItems: parsed.tiffinItems ?? fallback.tiffinItems,
      cateringItems: parsed.cateringItems ?? fallback.cateringItems,
      mediaAssets: parsed.mediaAssets ?? fallback.mediaAssets,
      orders: parsed.orders ?? [],
    };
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
  storageMode: "supabase" | "local";
}

function shapePortalData(
  snapshot: Omit<StoreSnapshot, "orders">,
  storageMode: "supabase" | "local"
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

  return {
    week: snapshot.week,
    tuesdayItems,
    fridayItems,
    catalogItems,
    allTiffinItems: sortedTiffin,
    cateringItems,
    mediaAssets: snapshot.mediaAssets,
    storageMode,
  };
}

export async function getLivePortalData(): Promise<LivePortalData> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      try {
        const [weekRes, tiffinRes, cateringRes, mediaRes] = await Promise.all([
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
  return shapePortalData(local, "local");
}

export async function publishTiffinMenu(payload: {
  week: Partial<TiffinWeek>;
  items: TiffinItem[];
}): Promise<LivePortalData> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const weekRecord: TiffinWeek = {
        id: "active-week",
        week_label: payload.week.week_label || "This Week's Menu",
        tuesday_label:
          payload.week.tuesday_label || "Tuesday Delivery • Weekdays",
        friday_label: payload.week.friday_label || "Friday Delivery • Weekends",
        announcement: payload.week.announcement || "",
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

      // Remove items deleted by admin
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
  return shapePortalData(local, "local");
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
  return shapePortalData(local, "local");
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

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function inferExtension(mimeType: string, originalName: string): string {
  const fromName = path.extname(originalName).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(fromName)) {
    return fromName;
  }
  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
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
  if (!ALLOWED_IMAGE_TYPES.has(params.mimeType)) {
    throw new Error(
      "Unsupported file type. Please upload a JPG, PNG, WebP, or GIF image."
    );
  }
  if (params.buffer.byteLength > 10 * 1024 * 1024) {
    throw new Error("File is too large. Maximum size is 10 MB.");
  }

  const ext = inferExtension(params.mimeType, params.originalName);
  const base = sanitizeFilename(path.basename(params.originalName, path.extname(params.originalName))) || "dish";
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

  // Local fallback mode: store file in uploads dir and record in local-store.json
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
  if (isSupabaseConfigured()) {
    const supabase = await getWriteSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("tiffin_orders")
        .upsert(order, { onConflict: "stripe_session_id" });
      if (error) {
        console.error("[Royal Bawarchi] Failed saving order to Supabase:", error);
      } else {
        return order;
      }
    }
  }

  const local = await readLocalStore();
  const idx = local.orders.findIndex(
    (o) => o.stripe_session_id === order.stripe_session_id
  );
  if (idx >= 0) {
    local.orders[idx] = order;
  } else {
    local.orders = [order, ...local.orders];
  }
  await writeLocalStore(local);
  return order;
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
  return (
    local.orders.find((o) => o.stripe_session_id === sessionId) ?? null
  );
}
