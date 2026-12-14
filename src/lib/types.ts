export type TiffinPlanType = "full_meal" | "curry_only";
export type TiffinSize = "medium" | "large";
export type TiffinDuration = "weekly" | "monthly";
export type DietaryCategory = "non-veg" | "veg";
export type DeliveryDay = "tuesday" | "friday" | "catalog";
export type TraySize = "small" | "medium" | "large";
export type TiffinDeliveryStatus = "active" | "paused" | "delivered" | "cancelled";
export type CateringQuoteStatus = "quoted" | "confirmed" | "delivered" | "cancelled";
export type FulfillmentType = "delivery" | "pickup";

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  category:
    | "tiffin"
    | "catering"
    | "hero"
    | "brand"
    | "flyer"
    | "video"
    | "review"
    | "general";
  created_at: string;
}

export interface TiffinWeek {
  id: string;
  week_label: string;
  tuesday_label: string;
  friday_label: string;
  announcement: string;
  auto_week_dates?: boolean;
  is_published: boolean;
  updated_at: string;
}

export interface TiffinItem {
  id: string;
  name: string;
  accompaniment: string;
  description: string;
  category: DietaryCategory;
  is_popular: boolean;
  delivery_day: DeliveryDay;
  slot_order: number;
  is_active: boolean;
  image_url: string;
  media_asset_id?: string | null;
  updated_at?: string;
}

export interface CateringItem {
  id: string;
  name: string;
  description: string;
  category: string;
  dietary: DietaryCategory;
  serves_small: string;
  serves_medium: string;
  serves_large: string;
  is_popular: boolean;
  is_available: boolean;
  sort_order: number;
  image_url: string;
  media_asset_id?: string | null;
  updated_at?: string;
}

export interface TiffinOrderConfig {
  planType: TiffinPlanType;
  size: TiffinSize;
  duration: TiffinDuration;
  nonVegPro: boolean;
}

export interface TiffinOrderRecord {
  id: string;
  stripe_session_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  delivery_notes?: string;
  plan_type: TiffinPlanType;
  size: TiffinSize;
  duration: TiffinDuration;
  non_veg_pro: boolean;
  total_amount_cents: number;
  status: "pending" | "paid" | "demo_paid" | "interac_pending";
  delivery_status?: TiffinDeliveryStatus;
  source?: "web" | "manual";
  week_label: string;
  created_at: string;
}

export interface CateringTraySelection {
  item_id: string;
  item_name: string;
  size: TraySize;
  quantity: number;
}

export interface CateringQuoteRecord {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  fulfillment_type: FulfillmentType;
  event_date: string;
  guest_count: string;
  trays: CateringTraySelection[];
  trays_summary: string;
  notes: string;
  status: CateringQuoteStatus;
  source?: "web" | "manual";
  created_at: string;
}

export interface KitchenSettings {
  id: string;
  kitchen_origin_address: string;
  driver_whatsapp_number: string;
  interac_email: string;
  updated_at: string;
}

export interface DeliveryStop {
  id: string;
  orderKind: "tiffin" | "catering";
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  orderSummary: string;
  notes: string;
  status: string;
  createdAt: string;
}

export interface CateringSelectionItem {
  item: CateringItem;
  quantities: Record<TraySize, number>;
}

export interface PreparationVideo {
  id: string;
  title: string;
  caption: string;
  video_url: string;
  poster_url?: string;
  duration_label?: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at?: string;
}

export interface CustomerReview {
  id: string;
  customer_name: string;
  caption: string;
  image_url: string;
  media_asset_id?: string | null;
  rating: number;
  service_type?: string;
  source?: "website" | "admin";
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at?: string;
}

export interface StoreSnapshot {
  week: TiffinWeek;
  tiffinItems: TiffinItem[];
  cateringItems: CateringItem[];
  mediaAssets: MediaAsset[];
  orders: TiffinOrderRecord[];
  cateringQuotes: CateringQuoteRecord[];
  kitchenSettings: KitchenSettings;
  preparationVideos: PreparationVideo[];
  customerReviews: CustomerReview[];
}
