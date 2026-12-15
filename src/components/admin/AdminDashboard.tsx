"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChefHat,
  Clapperboard,
  Clock,
  Cloud,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Rocket,
  Route,
  ThumbsUp,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { AdminSession } from "@/lib/auth";
import type { AdminOperationsData, LivePortalData } from "@/lib/data-store";
import type {
  CateringItem,
  CustomerReview,
  DeliveryDay,
  DietaryCategory,
  MediaAsset,
  PreparationVideo,
  TiffinItem,
  TiffinWeek,
} from "@/lib/types";
import { MediaPickerModal } from "./MediaPickerModal";
import { OrdersAndRoutesTab } from "./OrdersAndRoutesTab";
import { ShowcaseManagerTab } from "./ShowcaseManagerTab";

interface AdminDashboardProps {
  initialData: LivePortalData;
  initialOperations: AdminOperationsData;
  session: AdminSession;
}

type AdminTab = "orders" | "tiffin" | "catering" | "showcase" | "media";

export function AdminDashboard({
  initialData,
  initialOperations,
  session,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");

  // Live Editable State
  const [week, setWeek] = useState<TiffinWeek>(initialData.week);
  const [tiffinItems, setTiffinItems] = useState<TiffinItem[]>(
    initialData.allTiffinItems
  );
  const [cateringItems, setCateringItems] = useState<CateringItem[]>(
    initialData.cateringItems
  );
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(
    initialData.mediaAssets
  );
  const [prepVideos, setPrepVideos] = useState<PreparationVideo[]>(
    initialData.preparationVideos
  );
  const [customerReviews, setCustomerReviews] = useState<CustomerReview[]>(
    initialData.customerReviews
  );

  // Dirty flags & publishing state
  const [tiffinDirty, setTiffinDirty] = useState(false);
  const [cateringDirty, setCateringDirty] = useState(false);
  const [showcaseDirty, setShowcaseDirty] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Dish Editor Modals
  const [editingTiffin, setEditingTiffin] = useState<TiffinItem | null>(null);
  const [isNewTiffin, setIsNewTiffin] = useState(false);

  const [editingCatering, setEditingCatering] = useState<CateringItem | null>(
    null
  );
  const [isNewCatering, setIsNewCatering] = useState(false);

  // Media Picker Modal State
  const [mediaPickerTarget, setMediaPickerTarget] = useState<{
    kind:
      | "tiffin-editor"
      | "catering-editor"
      | "tiffin-direct"
      | "catering-direct"
      | "review-pick"
      | "standalone";
    itemId?: string;
    currentUrl?: string;
    defaultCategory?: MediaAsset["category"];
    onCustomSelect?: (asset: MediaAsset) => void;
  } | null>(null);

  const tuesdayItems = useMemo(
    () =>
      tiffinItems
        .filter((i) => i.delivery_day === "tuesday")
        .sort((a, b) => a.slot_order - b.slot_order),
    [tiffinItems]
  );

  const fridayItems = useMemo(
    () =>
      tiffinItems
        .filter((i) => i.delivery_day === "friday")
        .sort((a, b) => a.slot_order - b.slot_order),
    [tiffinItems]
  );

  const catalogItems = useMemo(
    () => tiffinItems.filter((i) => i.delivery_day === "catalog"),
    [tiffinItems]
  );

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  // --- Tiffin Handlers ---
  function openNewTiffinModal(day: DeliveryDay) {
    const defaultImg =
      mediaAssets.find((m) => m.category === "tiffin")?.url ||
      "/images/seed/chicken-tikka-masala.jpg";
    setIsNewTiffin(true);
    setEditingTiffin({
      id: `tiffin-${Date.now().toString(36)}`,
      name: "",
      accompaniment: "+ Fresh Naan",
      description: "",
      category: "non-veg",
      is_popular: false,
      delivery_day: day,
      slot_order:
        day === "tuesday"
          ? tuesdayItems.length + 1
          : day === "friday"
            ? fridayItems.length + 1
            : catalogItems.length + 10,
      is_active: day !== "catalog",
      image_url: defaultImg,
      media_asset_id: null,
    });
  }

  function saveTiffinDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTiffin || !editingTiffin.name.trim()) return;

    // Enforce max 3 active slots per delivery day smoothly
    if (
      (editingTiffin.delivery_day === "tuesday" &&
        tuesdayItems.filter((i) => i.id !== editingTiffin.id).length >= 3) ||
      (editingTiffin.delivery_day === "friday" &&
        fridayItems.filter((i) => i.id !== editingTiffin.id).length >= 3)
    ) {
      showToast(
        "error",
        `${editingTiffin.delivery_day === "tuesday" ? "Tuesday" : "Friday"} already has 3 curries assigned. Move one to Catalog first.`
      );
      return;
    }

    setTiffinItems((prev) => {
      const exists = prev.some((i) => i.id === editingTiffin.id);
      const normalized: TiffinItem = {
        ...editingTiffin,
        is_active: editingTiffin.delivery_day !== "catalog",
      };
      if (exists) {
        return prev.map((i) => (i.id === normalized.id ? normalized : i));
      }
      return [...prev, normalized];
    });
    setTiffinDirty(true);
    setEditingTiffin(null);
  }

  function moveTiffinToDay(id: string, targetDay: DeliveryDay) {
    if (targetDay === "tuesday" && tuesdayItems.length >= 3) {
      showToast(
        "error",
        "Tuesday already has 3 curries. Move one dish to Catalog first."
      );
      return;
    }
    if (targetDay === "friday" && fridayItems.length >= 3) {
      showToast(
        "error",
        "Friday already has 3 curries. Move one dish to Catalog first."
      );
      return;
    }

    setTiffinItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextOrder =
          targetDay === "tuesday"
            ? tuesdayItems.length + 1
            : targetDay === "friday"
              ? fridayItems.length + 1
              : 20;
        return {
          ...item,
          delivery_day: targetDay,
          is_active: targetDay !== "catalog",
          slot_order: nextOrder,
        };
      })
    );
    setTiffinDirty(true);
  }

  function reorderDaySlot(day: "tuesday" | "friday", id: string, dir: -1 | 1) {
    const list = day === "tuesday" ? [...tuesdayItems] : [...fridayItems];
    const index = list.findIndex((i) => i.id === id);
    const swapIdx = index + dir;
    if (index < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    const temp = list[index];
    list[index] = list[swapIdx];
    list[swapIdx] = temp;

    const orderMap = new Map(list.map((item, idx) => [item.id, idx + 1]));
    setTiffinItems((prev) =>
      prev.map((item) =>
        orderMap.has(item.id)
          ? { ...item, slot_order: orderMap.get(item.id)! }
          : item
      )
    );
    setTiffinDirty(true);
  }

  function deleteTiffinItem(id: string) {
    setTiffinItems((prev) => prev.filter((i) => i.id !== id));
    setTiffinDirty(true);
  }

  async function handlePublishTiffin() {
    setIsPublishing(true);
    try {
      const res = await fetch("/api/admin/tiffin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week, items: tiffinItems }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        data?: LivePortalData;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Publish failed.");
      }
      if (data.data) {
        setWeek(data.data.week);
        setTiffinItems(data.data.allTiffinItems);
      }
      setTiffinDirty(false);
      showToast(
        "success",
        "Weekly Tiffin Menu published! Customer Portal updated immediately."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not publish menu."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  // --- Catering Handlers ---
  function openNewCateringModal() {
    const defaultImg =
      mediaAssets.find((m) => m.category === "catering")?.url ||
      "/images/seed/chicken-dum-biryani.jpg";
    setIsNewCatering(true);
    setEditingCatering({
      id: `cat-${Date.now().toString(36)}`,
      name: "",
      description: "",
      category: "Royal Biryanis",
      dietary: "non-veg",
      serves_small: "Serves 10–12",
      serves_medium: "Serves 20–25",
      serves_large: "Serves 35–45",
      is_popular: false,
      is_available: true,
      sort_order: cateringItems.length + 1,
      image_url: defaultImg,
      media_asset_id: null,
    });
  }

  function saveCateringDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCatering || !editingCatering.name.trim()) return;

    setCateringItems((prev) => {
      const exists = prev.some((i) => i.id === editingCatering.id);
      if (exists) {
        return prev.map((i) =>
          i.id === editingCatering.id ? editingCatering : i
        );
      }
      return [...prev, editingCatering];
    });
    setCateringDirty(true);
    setEditingCatering(null);
  }

  function toggleCateringAvailability(id: string) {
    setCateringItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, is_available: !i.is_available } : i
      )
    );
    setCateringDirty(true);
  }

  function deleteCateringItem(id: string) {
    setCateringItems((prev) => prev.filter((i) => i.id !== id));
    setCateringDirty(true);
  }

  async function handlePublishCatering() {
    setIsPublishing(true);
    try {
      const res = await fetch("/api/admin/catering", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cateringItems }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        data?: LivePortalData;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Publish failed.");
      }
      if (data.data) {
        setCateringItems(data.data.cateringItems);
      }
      setCateringDirty(false);
      showToast(
        "success",
        "Catering Menu published! Customer Portal updated immediately."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not publish catering menu."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  async function handlePublishShowcase() {
    setIsPublishing(true);
    try {
      const res = await fetch("/api/admin/showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videos: prepVideos,
          reviews: customerReviews,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        data?: LivePortalData;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Publish failed.");
      }
      if (data.data) {
        setPrepVideos(data.data.preparationVideos);
        setCustomerReviews(data.data.customerReviews);
      }
      setShowcaseDirty(false);
      showToast(
        "success",
        "Preparation Videos & Customer Reviews published live!"
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error
          ? err.message
          : "Could not publish videos & reviews."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  // --- Media Picker Resolution ---
  function handleMediaSelected(asset: MediaAsset) {
    if (!mediaPickerTarget) return;

    if (
      mediaPickerTarget.kind === "review-pick" &&
      mediaPickerTarget.onCustomSelect
    ) {
      mediaPickerTarget.onCustomSelect(asset);
      return;
    }

    if (mediaPickerTarget.kind === "tiffin-editor" && editingTiffin) {
      setEditingTiffin({
        ...editingTiffin,
        image_url: asset.url,
        media_asset_id: asset.id,
      });
    } else if (
      mediaPickerTarget.kind === "catering-editor" &&
      editingCatering
    ) {
      setEditingCatering({
        ...editingCatering,
        image_url: asset.url,
        media_asset_id: asset.id,
      });
    } else if (
      mediaPickerTarget.kind === "tiffin-direct" &&
      mediaPickerTarget.itemId
    ) {
      setTiffinItems((prev) =>
        prev.map((i) =>
          i.id === mediaPickerTarget.itemId
            ? { ...i, image_url: asset.url, media_asset_id: asset.id }
            : i
        )
      );
      setTiffinDirty(true);
    } else if (
      mediaPickerTarget.kind === "catering-direct" &&
      mediaPickerTarget.itemId
    ) {
      setCateringItems((prev) =>
        prev.map((i) =>
          i.id === mediaPickerTarget.itemId
            ? { ...i, image_url: asset.url, media_asset_id: asset.id }
            : i
        )
      );
      setCateringDirty(true);
    }
  }

  function handleAssetUploaded(asset: MediaAsset) {
    setMediaAssets((prev) => {
      if (prev.some((a) => a.id === asset.id)) return prev;
      return [asset, ...prev];
    });
    showToast("success", `Uploaded "${asset.name}" and added to Media Library.`);
  }

  return (
    <div className="min-h-screen bg-cream-50 pb-16">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-40 border-b border-black/8 bg-navy-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-gold-400/60">
              <Image
                src="/images/brand/logo.jpeg"
                alt="Royal Bawarchi"
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
            <div>
              <span className="block font-serif text-base font-bold leading-tight sm:text-lg">
                Royal Bawarchi Admin
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-neutral-300">
                {initialData.storageMode === "supabase" ? (
                  <>
                    <Cloud className="h-3 w-3 text-uber-500" />
                    Supabase Cloud Live • {session.email}
                  </>
                ) : initialData.storageMode === "blob" ? (
                  <>
                    <Cloud className="h-3 w-3 text-uber-500" />
                    Vercel Cloud Storage Live • {session.email}
                  </>
                ) : (
                  <>
                    <Database className="h-3 w-3 text-gold-400" />
                    Local Preview Store • {session.email}
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <span>View Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-200 transition hover:bg-red-600/80 hover:border-red-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-4 bottom-5 z-50 max-w-md animate-in fade-in slide-in-from-bottom-2">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold text-white shadow-xl sm:text-sm ${
              toast.type === "success" ? "bg-uber-600" : "bg-red-600"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Admin Workspace */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Tabs + Context Publish Bar */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="inline-flex flex-wrap rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-black/6">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "orders"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-cream-100"
              }`}
            >
              <Route className="h-4 w-4" />
              <span>
                Orders &amp; Driver Routes (
                {initialOperations.tiffinOrders.length +
                  initialOperations.cateringQuotes.length}
                )
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tiffin")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "tiffin"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-cream-100"
              }`}
            >
              <UtensilsCrossed className="h-4 w-4" />
              <span>Tiffin Manager</span>
              {tiffinDirty && (
                <span className="h-2 w-2 rounded-full bg-gold-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("catering")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "catering"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-cream-100"
              }`}
            >
              <ChefHat className="h-4 w-4" />
              <span>Catering Manager</span>
              {cateringDirty && (
                <span className="h-2 w-2 rounded-full bg-gold-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("showcase")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "showcase"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-cream-100"
              }`}
            >
              <Clapperboard className="h-4 w-4" />
              <span>
                Videos &amp; Reviews ({prepVideos.length + customerReviews.length})
              </span>
              {showcaseDirty && (
                <span className="h-2 w-2 rounded-full bg-gold-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("media")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "media"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-cream-100"
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              <span>Media Library ({mediaAssets.length})</span>
            </button>
          </div>

          {activeTab === "tiffin" && (
            <button
              type="button"
              onClick={handlePublishTiffin}
              disabled={isPublishing}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-uber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:opacity-60"
            >
              {isPublishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
              <span>
                {tiffinDirty ? "Publish Tiffin Changes *" : "Publish Live Menu"}
              </span>
            </button>
          )}

          {activeTab === "catering" && (
            <button
              type="button"
              onClick={handlePublishCatering}
              disabled={isPublishing}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-uber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:opacity-60"
            >
              {isPublishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
              <span>
                {cateringDirty
                  ? "Publish Catering Changes *"
                  : "Publish Catering Menu"}
              </span>
            </button>
          )}
        </div>

        {/* ===================== TAB 0: ORDERS & GOOGLE MAPS ROUTES ===================== */}
        {activeTab === "orders" && (
          <OrdersAndRoutesTab
            initialOperations={initialOperations}
            activeWeekLabel={week.week_label}
            onNotify={showToast}
          />
        )}

        {/* ===================== TAB 1: TIFFIN MANAGER ===================== */}
        {activeTab === "tiffin" && (
          <div className="space-y-8">
            {/* Active Week Settings */}
            <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-navy-900">
                    Weekly Banner &amp; Schedule Labels
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Keep dynamic auto-dates ON so the storefront automatically
                    updates to the current Tuesday–Friday delivery week every
                    week.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-cream-100 px-4 py-2 text-xs font-bold text-navy-900 ring-1 ring-black/6">
                  <input
                    type="checkbox"
                    checked={week.auto_week_dates !== false}
                    onChange={(e) => {
                      setWeek({ ...week, auto_week_dates: e.target.checked });
                      setTiffinDirty(true);
                    }}
                    className="h-4 w-4 accent-uber-600"
                  />
                  <span>Auto-Update Week Dates Every Week</span>
                </label>
              </div>

              {week.auto_week_dates !== false && (
                <div className="mt-4 rounded-2xl bg-uber-100/70 px-4 py-2.5 text-xs font-semibold text-emerald-950 ring-1 ring-uber-500/25">
                  Dynamic Auto-Dates Active — Storefront automatically shows{" "}
                  <strong>{week.week_label}</strong> ({week.tuesday_label} /{" "}
                  {week.friday_label}) and rolls forward automatically every
                  weekend. Uncheck above to set a custom holiday label.
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Active Week Label
                  </label>
                  <input
                    type="text"
                    disabled={week.auto_week_dates !== false}
                    value={week.week_label}
                    onChange={(e) => {
                      setWeek({ ...week, week_label: e.target.value });
                      setTiffinDirty(true);
                    }}
                    placeholder="e.g. Auto-calculated week"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 disabled:bg-cream-100 disabled:text-neutral-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Tuesday Section Title
                  </label>
                  <input
                    type="text"
                    disabled={week.auto_week_dates !== false}
                    value={week.tuesday_label}
                    onChange={(e) => {
                      setWeek({ ...week, tuesday_label: e.target.value });
                      setTiffinDirty(true);
                    }}
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 disabled:bg-cream-100 disabled:text-neutral-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Friday Section Title
                  </label>
                  <input
                    type="text"
                    disabled={week.auto_week_dates !== false}
                    value={week.friday_label}
                    onChange={(e) => {
                      setWeek({ ...week, friday_label: e.target.value });
                      setTiffinDirty(true);
                    }}
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 disabled:bg-cream-100 disabled:text-neutral-500"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Customer Announcement Subtitle
                </label>
                <input
                  type="text"
                  value={week.announcement}
                  onChange={(e) => {
                    setWeek({ ...week, announcement: e.target.value });
                    setTiffinDirty(true);
                  }}
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
            </section>

            {/* Two-Column Tuesday (3) & Friday (3) Slot Builder */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {(
                [
                  {
                    day: "tuesday" as const,
                    title: "Tuesday Delivery (Weekdays)",
                    icon: Calendar,
                    accent: "bg-navy-900 text-white",
                    items: tuesdayItems,
                  },
                  {
                    day: "friday" as const,
                    title: "Friday Delivery (Weekends)",
                    icon: Clock,
                    accent: "bg-gold-500 text-white",
                    items: fridayItems,
                  },
                ] as const
              ).map((col) => {
                const Icon = col.icon;
                return (
                  <section
                    key={col.day}
                    className="flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6 sm:p-6"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${col.accent}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-navy-900">
                            {col.title}
                          </h3>
                          <p className="text-xs text-neutral-500">
                            {col.items.length} of 3 curries assigned
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={col.items.length >= 3}
                        onClick={() => openNewTiffinModal(col.day)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Dish
                      </button>
                    </div>

                    <div className="space-y-3">
                      {col.items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-3.5 rounded-2xl bg-cream-50 p-3 ring-1 ring-black/6"
                        >
                          {/* Clickable Thumbnail to Open Media Picker directly */}
                          <button
                            type="button"
                            onClick={() =>
                              setMediaPickerTarget({
                                kind: "tiffin-direct",
                                itemId: item.id,
                                currentUrl: item.image_url,
                                defaultCategory: "tiffin",
                              })
                            }
                            className="group relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-cream-200 ring-1 ring-black/10"
                            title="Click to change photo"
                          >
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              unoptimized={item.image_url.startsWith("/uploads/") || item.image_url.startsWith("/api/uploads/")}
                              sizes="96px"
                              className="object-cover"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-navy-950/55 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                              Change
                            </span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  item.category === "veg"
                                    ? "bg-emerald-600"
                                    : "bg-red-600"
                                }`}
                              />
                              <h4 className="truncate text-sm font-bold text-navy-900">
                                {item.name}
                              </h4>
                              {item.is_popular && (
                                <ThumbsUp className="h-3.5 w-3.5 text-red-600" />
                              )}
                            </div>
                            <p className="text-xs font-semibold text-gold-600">
                              {item.accompaniment}
                            </p>
                            <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
                              {item.description}
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewTiffin(false);
                                  setEditingTiffin({ ...item });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-navy-900 ring-1 ring-black/10 hover:bg-navy-900 hover:text-white"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  moveTiffinToDay(item.id, "catalog")
                                }
                                className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-600 ring-1 ring-black/10 hover:bg-neutral-100"
                              >
                                Unassign
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  reorderDaySlot(col.day, item.id, -1)
                                }
                                className="rounded-lg bg-white p-1 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                                title="Move up"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === col.items.length - 1}
                                onClick={() =>
                                  reorderDaySlot(col.day, item.id, 1)
                                }
                                className="rounded-lg bg-white p-1 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                                title="Move down"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {col.items.length < 3 && (
                        <button
                          type="button"
                          onClick={() => openNewTiffinModal(col.day)}
                          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-neutral-300 py-5 text-xs font-bold text-neutral-500 transition hover:border-navy-900 hover:text-navy-900"
                        >
                          <Plus className="h-4 w-4" />
                          <span>
                            Add Curry Slot ({col.items.length + 1}/3) or assign
                            from Dish Bank below
                          </span>
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Dish Catalog Bank (Saved Dishes for Fast Weekly Swapping) */}
            <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-bold text-navy-900">
                    Saved Curry Bank ({catalogItems.length})
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Quickly assign saved Nawabi dishes to Tuesday or Friday, or
                    create new recipes for future weeks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNewTiffinModal("catalog")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Curry in Bank
                </button>
              </div>

              {catalogItems.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {catalogItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl bg-cream-50 p-3 ring-1 ring-black/6"
                    >
                      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-cream-200">
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          unoptimized={item.image_url.startsWith("/uploads/") || item.image_url.startsWith("/api/uploads/")}
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-navy-900">
                          {item.name}
                        </p>
                        <p className="text-[11px] font-semibold text-gold-600">
                          {item.accompaniment}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveTiffinToDay(item.id, "tuesday")}
                            className="rounded-md bg-navy-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-navy-800"
                          >
                            → Tuesday
                          </button>
                          <button
                            type="button"
                            onClick={() => moveTiffinToDay(item.id, "friday")}
                            className="rounded-md bg-gold-500 px-2 py-1 text-[10px] font-bold text-white hover:bg-gold-600"
                          >
                            → Friday
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewTiffin(false);
                              setEditingTiffin({ ...item });
                            }}
                            className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-neutral-700 ring-1 ring-black/10"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTiffinItem(item.id)}
                            className="rounded-md bg-white p-1 text-red-600 ring-1 ring-black/10 hover:bg-red-50"
                            title="Delete dish"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-neutral-500">
                  All curries are currently assigned to Tuesday or Friday.
                </p>
              )}
            </section>
          </div>
        )}

        {/* ===================== TAB 2: CATERING MANAGER ===================== */}
        {activeTab === "catering" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6">
              <div>
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  Catering Trays Catalog ({cateringItems.length})
                </h2>
                <p className="text-xs text-neutral-500">
                  Add, edit, toggle visibility, or remove tray offerings shown
                  on the Catering tab. Quote-only (no public pricing).
                </p>
              </div>
              <button
                type="button"
                onClick={openNewCateringModal}
                className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-navy-800 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Catering Item</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {cateringItems.map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition ${
                    item.is_available
                      ? "ring-black/6"
                      : "opacity-65 ring-dashed ring-neutral-300"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full bg-cream-100">
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      fill
                      unoptimized={item.image_url.startsWith("/uploads/") || item.image_url.startsWith("/api/uploads/")}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMediaPickerTarget({
                          kind: "catering-direct",
                          itemId: item.id,
                          currentUrl: item.image_url,
                          defaultCategory: "catering",
                        })
                      }
                      className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-navy-950/85 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs transition hover:bg-navy-900"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Change Photo
                    </button>
                    <span
                      className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        item.is_available
                          ? "bg-uber-500 text-white"
                          : "bg-neutral-700 text-white"
                      }`}
                    >
                      {item.is_available ? "Live" : "Hidden"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-[11px] font-bold text-gold-600 uppercase">
                      {item.category}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-navy-900">
                      {item.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-600">
                      {item.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold text-neutral-600">
                      <span className="rounded-md bg-cream-100 px-2 py-0.5">
                        S: {item.serves_small}
                      </span>
                      <span className="rounded-md bg-cream-100 px-2 py-0.5">
                        M: {item.serves_medium}
                      </span>
                      <span className="rounded-md bg-cream-100 px-2 py-0.5">
                        L: {item.serves_large}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewCatering(false);
                            setEditingCatering({ ...item });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCateringAvailability(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-cream-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-cream-200"
                        >
                          {item.is_available ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Show
                            </>
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCateringItem(item.id)}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        title="Remove catering item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ===================== TAB 3: PREPARATION VIDEOS & REVIEWS ===================== */}
        {activeTab === "showcase" && (
          <ShowcaseManagerTab
            videos={prepVideos}
            reviews={customerReviews}
            onChangeVideos={(next) => {
              setPrepVideos(next);
              setShowcaseDirty(true);
            }}
            onChangeReviews={(next) => {
              setCustomerReviews(next);
              setShowcaseDirty(true);
            }}
            onAssetUploaded={handleAssetUploaded}
            onOpenReviewImagePicker={(onPicked) =>
              setMediaPickerTarget({
                kind: "review-pick",
                defaultCategory: "review",
                onCustomSelect: onPicked,
              })
            }
            isDirty={showcaseDirty}
            isPublishing={isPublishing}
            onPublish={handlePublishShowcase}
            onNotify={showToast}
          />
        )}

        {/* ===================== TAB 4: MEDIA LIBRARY ===================== */}
        {activeTab === "media" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6">
              <div>
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  Royal Bawarchi Media Library ({mediaAssets.length} Assets)
                </h2>
                <p className="text-xs text-neutral-500">
                  Includes your seeded local assets, studio dish photos, and any
                  photos uploaded via the Media Picker.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMediaPickerTarget({
                    kind: "standalone",
                    defaultCategory: "tiffin",
                  })
                }
                className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-uber-600 sm:text-sm"
              >
                <ImagePlus className="h-4 w-4" />
                <span>Upload New Media</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {mediaAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/6"
                >
                  <div className="relative aspect-[4/3] w-full bg-cream-100">
                    {asset.mime_type.startsWith("video/") ? (
                      <video
                        src={asset.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover bg-black"
                      />
                    ) : (
                      <Image
                        src={asset.url}
                        alt={asset.name}
                        fill
                        unoptimized={
                          asset.url.startsWith("/uploads/") ||
                          asset.url.startsWith("/api/uploads/")
                        }
                        sizes="(max-width: 640px) 50vw, 20vw"
                        className="object-cover"
                      />
                    )}
                    <span className="absolute bottom-2 left-2 rounded-full bg-navy-950/75 px-2 py-0.5 text-[10px] font-bold text-white capitalize">
                      {asset.category}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-bold text-navy-900">
                      {asset.name}
                    </p>
                    <p className="truncate text-[10px] text-neutral-400">
                      {asset.storage_path}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* ===================== TIFFIN DISH EDITOR MODAL ===================== */}
      {editingTiffin && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <h3 className="font-serif text-lg font-bold text-navy-900">
                {isNewTiffin ? "Add Tiffin Curry" : "Edit Tiffin Curry"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTiffin(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={saveTiffinDraft}
              className="max-h-[80vh] space-y-4 overflow-y-auto p-6"
            >
              {/* Dish Photo + Dual-Action Media Picker Trigger */}
              <div className="flex items-center gap-4 rounded-2xl bg-cream-50 p-3.5 ring-1 ring-black/6">
                <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-cream-200">
                  <Image
                    src={editingTiffin.image_url}
                    alt={editingTiffin.name || "Dish preview"}
                    fill
                    unoptimized={editingTiffin.image_url.startsWith("/uploads/") || editingTiffin.image_url.startsWith("/api/uploads/")}
                    sizes="128px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-navy-900">Dish Photo</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    Choose an existing photo from the Media Library or upload a
                    brand-new image.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPickerTarget({
                        kind: "tiffin-editor",
                        currentUrl: editingTiffin.image_url,
                        defaultCategory: "tiffin",
                      })
                    }
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Select or Upload Photo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingTiffin.name}
                    onChange={(e) =>
                      setEditingTiffin({ ...editingTiffin, name: e.target.value })
                    }
                    placeholder="e.g. Dum Ka Chicken"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Accompaniment
                  </label>
                  <input
                    type="text"
                    value={editingTiffin.accompaniment}
                    onChange={(e) =>
                      setEditingTiffin({
                        ...editingTiffin,
                        accompaniment: e.target.value,
                      })
                    }
                    placeholder="e.g. + Fresh Naan / + Zeera Rice"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingTiffin.description}
                  onChange={(e) =>
                    setEditingTiffin({
                      ...editingTiffin,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe flavors, spices, and preparation..."
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Assign To
                  </label>
                  <select
                    value={editingTiffin.delivery_day}
                    onChange={(e) =>
                      setEditingTiffin({
                        ...editingTiffin,
                        delivery_day: e.target.value as DeliveryDay,
                      })
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-navy-900"
                  >
                    <option value="tuesday">Tuesday (Weekdays)</option>
                    <option value="friday">Friday (Weekends)</option>
                    <option value="catalog">Saved Bank (Catalog)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Dietary Type
                  </label>
                  <select
                    value={editingTiffin.category}
                    onChange={(e) =>
                      setEditingTiffin({
                        ...editingTiffin,
                        category: e.target.value as DietaryCategory,
                      })
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-navy-900"
                  >
                    <option value="non-veg">Non-Veg</option>
                    <option value="veg">Veg</option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-navy-900">
                    <input
                      type="checkbox"
                      checked={editingTiffin.is_popular}
                      onChange={(e) =>
                        setEditingTiffin({
                          ...editingTiffin,
                          is_popular: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded accent-navy-900"
                    />
                    <span>Most Popular Badge</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTiffin(null)}
                  className="rounded-full border border-neutral-200 px-5 py-2.5 text-xs font-bold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-navy-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Save to Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== CATERING ITEM EDITOR MODAL ===================== */}
      {editingCatering && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <h3 className="font-serif text-lg font-bold text-navy-900">
                {isNewCatering ? "Add Catering Item" : "Edit Catering Item"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCatering(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={saveCateringDraft}
              className="max-h-[80vh] space-y-4 overflow-y-auto p-6"
            >
              {/* Photo + Media Picker */}
              <div className="flex items-center gap-4 rounded-2xl bg-cream-50 p-3.5 ring-1 ring-black/6">
                <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-cream-200">
                  <Image
                    src={editingCatering.image_url}
                    alt={editingCatering.name || "Catering item preview"}
                    fill
                    unoptimized={
                      editingCatering.image_url.startsWith("/uploads/") ||
                      editingCatering.image_url.startsWith("/api/uploads/")
                    }
                    sizes="128px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-navy-900">
                    Catering Item Photo
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    Select from Media Library or upload a new dish image.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPickerTarget({
                        kind: "catering-editor",
                        currentUrl: editingCatering.image_url,
                        defaultCategory: "catering",
                      })
                    }
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Select or Upload Photo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCatering.name}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        name: e.target.value,
                      })
                    }
                    placeholder="e.g. Zafrani Chicken Biryani"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Category
                  </label>
                  <input
                    type="text"
                    value={editingCatering.category}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        category: e.target.value,
                      })
                    }
                    placeholder="e.g. Royal Biryanis"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingCatering.description}
                  onChange={(e) =>
                    setEditingCatering({
                      ...editingCatering,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Small Tray Guide
                  </label>
                  <input
                    type="text"
                    value={editingCatering.serves_small}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        serves_small: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Medium Tray Guide
                  </label>
                  <input
                    type="text"
                    value={editingCatering.serves_medium}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        serves_medium: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Large Tray Guide
                  </label>
                  <input
                    type="text"
                    value={editingCatering.serves_large}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        serves_large: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <select
                  value={editingCatering.dietary}
                  onChange={(e) =>
                    setEditingCatering({
                      ...editingCatering,
                      dietary: e.target.value as DietaryCategory,
                    })
                  }
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold outline-none"
                >
                  <option value="non-veg">Non-Veg</option>
                  <option value="veg">Veg</option>
                </select>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-navy-900">
                  <input
                    type="checkbox"
                    checked={editingCatering.is_popular}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        is_popular: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-navy-900"
                  />
                  Crowd Favorite
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-navy-900">
                  <input
                    type="checkbox"
                    checked={editingCatering.is_available}
                    onChange={(e) =>
                      setEditingCatering({
                        ...editingCatering,
                        is_available: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-navy-900"
                  />
                  Visible on Storefront
                </label>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingCatering(null)}
                  className="rounded-full border border-neutral-200 px-5 py-2.5 text-xs font-bold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-navy-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Save to Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== DUAL-ACTION MEDIA PICKER MODAL ===================== */}
      <MediaPickerModal
        isOpen={Boolean(mediaPickerTarget)}
        onClose={() => setMediaPickerTarget(null)}
        assets={mediaAssets}
        currentImageUrl={mediaPickerTarget?.currentUrl}
        defaultCategory={mediaPickerTarget?.defaultCategory}
        onSelect={handleMediaSelected}
        onAssetUploaded={handleAssetUploaded}
      />
    </div>
  );
}
