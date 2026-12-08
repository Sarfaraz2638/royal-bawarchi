export type TiffinPlanType = "full_meal" | "curry_only";
export type TiffinSize = "medium" | "large";
export type TiffinDuration = "weekly" | "monthly";
export type DietaryCategory = "non-veg" | "veg";
export type DeliveryDay = "tuesday" | "friday" | "catalog";
export type TraySize = "small" | "medium" | "large";

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  category: "tiffin" | "catering" | "hero" | "brand" | "flyer" | "general";
  created_at: string;
}

export interface TiffinWeek {
  id: string;
  week_label: string;
  tuesday_label: string;
  friday_label: string;
  announcement: string;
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
  status: "pending" | "paid" | "demo_paid";
  week_label: string;
  created_at: string;
}

export interface CateringSelectionItem {
  item: CateringItem;
  quantities: Record<TraySize, number>;
}

export interface StoreSnapshot {
  week: TiffinWeek;
  tiffinItems: TiffinItem[];
  cateringItems: CateringItem[];
  mediaAssets: MediaAsset[];
  orders: TiffinOrderRecord[];
}
