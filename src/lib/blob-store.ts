/**
 * Strongly-Consistent Immutable Encrypted Vercel Blob Store
 * ----------------------------------------------------------------------------
 * Avoids Vercel Blob's public CDN overwrite propagation delay by NEVER
 * overwriting an existing blob pathname. Every write creates a brand-new
 * immutable encrypted pathname (`<prefix>/<id>__<paddedTs>_<rand>.enc`) and
 * deletes older versions of that same record. Reads use `list({ prefix })`
 * (which queries Blob origin metadata directly with zero CDN staleness) and
 * fetch only fresh immutable URLs.
 *
 * All customer/order/quote/review payloads are AES-256-GCM encrypted at rest.
 */

import crypto from "crypto";
import { del as blobDel, list as blobList, put as blobPut } from "@vercel/blob";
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

export type BlobCollection = "tiffin" | "catering" | "reviews";

export interface BlobConfigState {
  week: TiffinWeek;
  tiffinItems: TiffinItem[];
  cateringItems: CateringItem[];
  mediaAssets: MediaAsset[];
  kitchenSettings: KitchenSettings;
  preparationVideos: PreparationVideo[];
}

const CONFIG_PREFIX = "state/config/";
const RECORD_PREFIX: Record<BlobCollection, string> = {
  tiffin: "records/tiffin/",
  catering: "records/catering/",
  reviews: "records/reviews/",
};

export function isVercelBlobConfigured(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return Boolean(token && token.length > 16);
}

function deriveKey(): Buffer {
  const secret =
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
    process.env.LOCAL_SESSION_SECRET ||
    "royal-bawarchi-blob-key";
  return crypto
    .createHash("sha256")
    .update(`${secret}|royal-bawarchi-state-v1`)
    .digest();
}

function encryptJson(value: unknown): string {
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  });
}

function decryptJson<T>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw) as {
      v?: number;
      iv?: string;
      tag?: string;
      data?: string;
    };
    if (parsed.v === 1 && parsed.iv && parsed.tag && parsed.data) {
      const key = deriveKey();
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
      return JSON.parse(decrypted.toString("utf8")) as T;
    }
    return parsed as T;
  } catch (err) {
    console.error("[Royal Bawarchi] Failed decrypting blob record:", err);
    return null;
  }
}

function sanitizeKeySegment(id: string): string {
  return id.replace(/[^a-zA-Z0-9\-_]/g, "_").slice(0, 80) || "rec";
}

function paddedTimestamp(): string {
  return String(Date.now()).padStart(15, "0");
}

async function fetchAndDecryptUrl<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const raw = await res.text();
    return decryptJson<T>(raw);
  } catch {
    return null;
  }
}

async function safeDeleteUrls(urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  try {
    await blobDel(urls);
  } catch (err) {
    console.warn("[Royal Bawarchi] Non-fatal old blob cleanup warning:", err);
  }
}

/** Read latest immutable config blob (menus, videos, media library, kitchen settings) */
export async function readBlobConfig(): Promise<Partial<BlobConfigState> | null> {
  const { blobs } = await blobList({ prefix: CONFIG_PREFIX, limit: 100 });
  if (blobs.length === 0) return null;

  // Pick newest pathname descending (padded timestamp guarantees exact order)
  const sorted = [...blobs].sort((a, b) =>
    b.pathname.localeCompare(a.pathname)
  );
  return await fetchAndDecryptUrl<Partial<BlobConfigState>>(sorted[0].url);
}

/** Write brand-new immutable config blob & clean up older config versions */
export async function writeBlobConfig(config: BlobConfigState): Promise<void> {
  const { blobs: existing } = await blobList({
    prefix: CONFIG_PREFIX,
    limit: 100,
  });
  const rand = crypto.randomBytes(4).toString("hex");
  const pathname = `${CONFIG_PREFIX}${paddedTimestamp()}_${rand}.enc`;

  await blobPut(pathname, encryptJson(config), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/octet-stream",
    cacheControlMaxAge: 31536000,
  });

  if (existing.length > 0) {
    await safeDeleteUrls(existing.map((b) => b.url));
  }
}

/** Extract logical record key from `<prefix><safeId>__<ts>_<rand>.enc` */
function extractRecordKey(pathname: string, prefix: string): string {
  const rest = pathname.slice(prefix.length);
  const sepIdx = rest.indexOf("__");
  return sepIdx >= 0 ? rest.slice(0, sepIdx) : rest;
}

/** List & decrypt latest version of every active record in a collection */
export async function listBlobRecords<T extends { id: string }>(
  collection: BlobCollection
): Promise<T[]> {
  const prefix = RECORD_PREFIX[collection];
  const { blobs } = await blobList({ prefix, limit: 1000 });
  if (blobs.length === 0) return [];

  // Keep only the newest pathname per logical record ID
  const latestByKey = new Map<string, (typeof blobs)[number]>();
  for (const blob of blobs) {
    const key = extractRecordKey(blob.pathname, prefix);
    const current = latestByKey.get(key);
    if (!current || blob.pathname.localeCompare(current.pathname) > 0) {
      latestByKey.set(key, blob);
    }
  }

  const decoded = await Promise.all(
    Array.from(latestByKey.values()).map((b) => fetchAndDecryptUrl<T>(b.url))
  );

  const valid: T[] = [];
  for (const item of decoded) {
    if (item && item.id) {
      valid.push(item as T);
    }
  }
  return valid;
}

/** Write a brand-new immutable record blob and clean up previous versions of that ID */
export async function putBlobRecord<T extends { id: string }>(
  collection: BlobCollection,
  record: T
): Promise<T> {
  const prefix = RECORD_PREFIX[collection];
  const safeId = sanitizeKeySegment(record.id);
  const itemPrefix = `${prefix}${safeId}__`;

  const { blobs: oldVersions } = await blobList({
    prefix: itemPrefix,
    limit: 50,
  });

  const rand = crypto.randomBytes(4).toString("hex");
  const pathname = `${itemPrefix}${paddedTimestamp()}_${rand}.enc`;

  await blobPut(pathname, encryptJson(record), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/octet-stream",
    cacheControlMaxAge: 31536000,
  });

  if (oldVersions.length > 0) {
    await safeDeleteUrls(oldVersions.map((b) => b.url));
  }

  return record;
}

/** Delete all blob versions for a single record ID */
export async function deleteBlobRecord(
  collection: BlobCollection,
  id: string
): Promise<void> {
  const prefix = RECORD_PREFIX[collection];
  const safeId = sanitizeKeySegment(id);
  const itemPrefix = `${prefix}${safeId}__`;

  const { blobs } = await blobList({ prefix: itemPrefix, limit: 50 });
  if (blobs.length > 0) {
    await safeDeleteUrls(blobs.map((b) => b.url));
  }
}

/** Replace entire collection cleanly (used by Admin Showcase Reviews publish) */
export async function syncBlobRecords<T extends { id: string }>(
  collection: BlobCollection,
  nextRecords: T[]
): Promise<void> {
  const prefix = RECORD_PREFIX[collection];
  const { blobs: existing } = await blobList({ prefix, limit: 1000 });

  const keepKeys = new Set(nextRecords.map((r) => sanitizeKeySegment(r.id)));

  // Write updated/new versions for all kept records
  await Promise.all(nextRecords.map((rec) => putBlobRecord(collection, rec)));

  // Delete any blobs belonging to removed records
  const removedUrls = existing
    .filter((b) => !keepKeys.has(extractRecordKey(b.pathname, prefix)))
    .map((b) => b.url);

  if (removedUrls.length > 0) {
    await safeDeleteUrls(removedUrls);
  }
}

/** Compose full StoreSnapshot from strongly-consistent Blob prefixes */
export async function readFullBlobSnapshot(
  fallback: StoreSnapshot
): Promise<StoreSnapshot> {
  const [config, orders, cateringQuotes, customerReviews] = await Promise.all([
    readBlobConfig(),
    listBlobRecords<TiffinOrderRecord>("tiffin"),
    listBlobRecords<CateringQuoteRecord>("catering"),
    listBlobRecords<CustomerReview>("reviews"),
  ]);

  const sortedOrders = [...orders].sort((a, b) =>
    (b.created_at || "").localeCompare(a.created_at || "")
  );
  const sortedQuotes = [...cateringQuotes].sort((a, b) =>
    (b.created_at || "").localeCompare(a.created_at || "")
  );
  const sortedReviews = [...customerReviews].sort((a, b) => {
    if ((a.sort_order ?? 0) !== (b.sort_order ?? 0)) {
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    }
    return (b.created_at || "").localeCompare(a.created_at || "");
  });

  return {
    week: config?.week ?? fallback.week,
    tiffinItems: config?.tiffinItems ?? fallback.tiffinItems,
    cateringItems: config?.cateringItems ?? fallback.cateringItems,
    mediaAssets: config?.mediaAssets ?? fallback.mediaAssets,
    kitchenSettings: {
      ...fallback.kitchenSettings,
      ...(config?.kitchenSettings ?? {}),
    },
    preparationVideos: config?.preparationVideos ?? fallback.preparationVideos,
    orders: sortedOrders,
    cateringQuotes: sortedQuotes,
    customerReviews: sortedReviews,
  };
}

/** Upload public media asset (dish photo / video / review screenshot) to Blob CDN */
export async function uploadPublicBlobMedia(params: {
  storagePath: string;
  buffer: Buffer;
  mimeType: string;
}): Promise<string> {
  const uploaded = await blobPut(params.storagePath, params.buffer, {
    access: "public",
    addRandomSuffix: false,
    contentType: params.mimeType,
  });
  return uploaded.url;
}
