"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  Check,
  CheckSquare,
  ChefHat,
  ClipboardCopy,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Route,
  Save,
  Search,
  Square,
  Trash2,
  Truck,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { AdminOperationsData } from "@/lib/data-store";
import {
  buildDriverDispatchMessage,
  buildDriverRouteLegs,
  buildDriverWhatsAppUrl,
  sortStopsByNeighborhood,
} from "@/lib/google-maps";
import { PLAN_LABELS, SIZE_LABELS } from "@/lib/pricing";
import type {
  CateringQuoteRecord,
  CateringQuoteStatus,
  DeliveryStop,
  FulfillmentType,
  KitchenSettings,
  TiffinDeliveryStatus,
  TiffinDuration,
  TiffinOrderRecord,
  TiffinPlanType,
  TiffinSize,
} from "@/lib/types";

interface OrdersAndRoutesTabProps {
  initialOperations: AdminOperationsData;
  activeWeekLabel: string;
  onNotify: (type: "success" | "error", message: string) => void;
}

type ViewFilter = "all" | "tiffin" | "catering" | "customers";

function formatTiffinSummary(order: TiffinOrderRecord): string {
  const plan = PLAN_LABELS[order.plan_type]?.name || order.plan_type;
  const size = SIZE_LABELS[order.size]?.name || order.size;
  const dur = order.duration === "monthly" ? "Monthly" : "Weekly";
  const pro = order.non_veg_pro ? " + Non-Veg Pro" : "";
  return `${plan} (${size}, ${dur})${pro}`;
}

function toDeliveryStop(
  item:
    | { kind: "tiffin"; record: TiffinOrderRecord }
    | { kind: "catering"; record: CateringQuoteRecord }
): DeliveryStop {
  if (item.kind === "tiffin") {
    const o = item.record;
    return {
      id: `tiffin:${o.id}`,
      orderKind: "tiffin",
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      customerEmail: o.customer_email,
      address: o.delivery_address,
      orderSummary: `${formatTiffinSummary(o)} • $${(o.total_amount_cents / 100).toFixed(0)}`,
      notes: o.delivery_notes || "",
      status: o.delivery_status || "active",
      createdAt: o.created_at,
    };
  }
  const q = item.record;
  return {
    id: `catering:${q.id}`,
    orderKind: "catering",
    customerName: q.customer_name,
    customerPhone: q.customer_phone,
    customerEmail: q.customer_email,
    address: q.fulfillment_type === "pickup" ? "" : q.delivery_address,
    orderSummary:
      q.trays_summary +
      (q.event_date ? ` • Event: ${q.event_date}` : "") +
      (q.guest_count ? ` (${q.guest_count} guests)` : ""),
    notes: q.notes || "",
    status: q.status,
    createdAt: q.created_at,
  };
}

export function OrdersAndRoutesTab({
  initialOperations,
  activeWeekLabel,
  onNotify,
}: OrdersAndRoutesTabProps) {
  const [tiffinOrders, setTiffinOrders] = useState<TiffinOrderRecord[]>(
    initialOperations.tiffinOrders
  );
  const [cateringQuotes, setCateringQuotes] = useState<CateringQuoteRecord[]>(
    initialOperations.cateringQuotes
  );
  const [settings, setSettings] = useState<KitchenSettings>(
    initialOperations.kitchenSettings
  );

  // Filters & search
  const [viewFilter, setViewFilter] = useState<ViewFilter>("all");
  const [search, setSearch] = useState("");

  // Driver Route Builder State (ordered list of stop IDs like "tiffin:<id>" or "catering:<id>")
  const [selectedStopIds, setSelectedStopIds] = useState<string[]>(() => {
    const initial: string[] = [];
    for (const o of initialOperations.tiffinOrders) {
      if (
        (o.delivery_status || "active") === "active" &&
        o.delivery_address.trim()
      ) {
        initial.push(`tiffin:${o.id}`);
      }
    }
    for (const q of initialOperations.cateringQuotes) {
      if (
        q.status === "confirmed" &&
        q.fulfillment_type === "delivery" &&
        q.delivery_address.trim()
      ) {
        initial.push(`catering:${q.id}`);
      }
    }
    return initial;
  });

  const [returnToKitchen, setReturnToKitchen] = useState(false);
  const [routeTitle, setRouteTitle] = useState(`Delivery Run • ${activeWeekLabel}`);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit Address / Notes Modal
  const [editingOrder, setEditingOrder] = useState<{
    kind: "tiffin" | "catering";
    id: string;
    customer_name: string;
    customer_phone: string;
    delivery_address: string;
    notes: string;
  } | null>(null);

  // Manual Order Modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualKind, setManualKind] = useState<"tiffin" | "catering">("tiffin");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualPlanType, setManualPlanType] =
    useState<TiffinPlanType>("full_meal");
  const [manualSize, setManualSize] = useState<TiffinSize>("large");
  const [manualDuration, setManualDuration] =
    useState<TiffinDuration>("weekly");
  const [manualNonVegPro, setManualNonVegPro] = useState(false);
  const [manualFulfillment, setManualFulfillment] =
    useState<FulfillmentType>("delivery");
  const [manualEventDate, setManualEventDate] = useState("");
  const [manualGuests, setManualGuests] = useState("");
  const [manualTraysSummary, setManualTraysSummary] = useState("");
  const [isAddingManual, setIsAddingManual] = useState(false);

  // Unified map of all stops by composite key
  const allStopsMap = useMemo(() => {
    const map = new Map<string, DeliveryStop>();
    for (const o of tiffinOrders) {
      const s = toDeliveryStop({ kind: "tiffin", record: o });
      map.set(s.id, s);
    }
    for (const q of cateringQuotes) {
      const s = toDeliveryStop({ kind: "catering", record: q });
      map.set(s.id, s);
    }
    return map;
  }, [tiffinOrders, cateringQuotes]);

  const orderedSelectedStops = useMemo(() => {
    return selectedStopIds
      .map((id) => allStopsMap.get(id))
      .filter((s): s is DeliveryStop => Boolean(s && s.address.trim()));
  }, [selectedStopIds, allStopsMap]);

  const routeLegs = useMemo(() => {
    return buildDriverRouteLegs({
      kitchenOrigin: settings.kitchen_origin_address,
      stops: orderedSelectedStops,
      returnToKitchen,
    });
  }, [settings.kitchen_origin_address, orderedSelectedStops, returnToKitchen]);

  const dispatchMessage = useMemo(() => {
    if (routeLegs.length === 0) return "";
    return buildDriverDispatchMessage({
      legs: routeLegs,
      routeTitle,
      kitchenOrigin: settings.kitchen_origin_address,
    });
  }, [routeLegs, routeTitle, settings.kitchen_origin_address]);

  const combinedOrders = useMemo(() => {
    const list: (
      | { kind: "tiffin"; record: TiffinOrderRecord; createdAt: string }
      | { kind: "catering"; record: CateringQuoteRecord; createdAt: string }
    )[] = [];

    if (viewFilter === "all" || viewFilter === "tiffin") {
      for (const o of tiffinOrders) {
        list.push({ kind: "tiffin", record: o, createdAt: o.created_at });
      }
    }
    if (viewFilter === "all" || viewFilter === "catering") {
      for (const q of cateringQuotes) {
        list.push({ kind: "catering", record: q, createdAt: q.created_at });
      }
    }

    const q = search.trim().toLowerCase();
    return list
      .filter((entry) => {
        if (!q) return true;
        const summary =
          entry.kind === "catering"
            ? entry.record.trays_summary
            : formatTiffinSummary(entry.record);
        const haystack = [
          entry.record.customer_name,
          entry.record.customer_phone,
          entry.record.customer_email,
          entry.record.delivery_address,
          summary,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [tiffinOrders, cateringQuotes, viewFilter, search]);

  // Deduplicated unique customer directory
  const uniqueCustomers = useMemo(() => {
    const byKey = new Map<
      string,
      {
        name: string;
        phone: string;
        email: string;
        address: string;
        tiffinCount: number;
        cateringCount: number;
        lastOrderAt: string;
      }
    >();

    const ingest = (
      name: string,
      phone: string,
      email: string,
      address: string,
      kind: "tiffin" | "catering",
      createdAt: string
    ) => {
      const normalizedPhone = phone.replace(/\D+/g, "");
      const key =
        normalizedPhone ||
        email.trim().toLowerCase() ||
        name.trim().toLowerCase();
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, {
          name,
          phone,
          email,
          address,
          tiffinCount: kind === "tiffin" ? 1 : 0,
          cateringCount: kind === "catering" ? 1 : 0,
          lastOrderAt: createdAt,
        });
      } else {
        if (kind === "tiffin") existing.tiffinCount += 1;
        else existing.cateringCount += 1;
        if (createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = createdAt;
          if (address && address !== "Kitchen Pickup") existing.address = address;
          if (email) existing.email = email;
        }
      }
    };

    for (const o of tiffinOrders) {
      ingest(
        o.customer_name,
        o.customer_phone,
        o.customer_email,
        o.delivery_address,
        "tiffin",
        o.created_at
      );
    }
    for (const q of cateringQuotes) {
      ingest(
        q.customer_name,
        q.customer_phone,
        q.customer_email,
        q.delivery_address,
        "catering",
        q.created_at
      );
    }

    const term = search.trim().toLowerCase();
    return Array.from(byKey.values())
      .filter((c) => {
        if (!term) return true;
        return [c.name, c.phone, c.email, c.address]
          .join(" ")
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => b.lastOrderAt.localeCompare(a.lastOrderAt));
  }, [tiffinOrders, cateringQuotes, search]);

  async function copyToClipboard(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify("success", `${label} copied to clipboard!`);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } catch {
      onNotify("error", "Clipboard permission blocked — select & copy manually.");
    }
  }

  function toggleStopSelection(stopId: string) {
    setSelectedStopIds((prev) =>
      prev.includes(stopId)
        ? prev.filter((id) => id !== stopId)
        : [...prev, stopId]
    );
  }

  function applyPreset(
    preset: "active_tiffins" | "confirmed_catering" | "all_deliveries" | "clear"
  ) {
    if (preset === "clear") {
      setSelectedStopIds([]);
      return;
    }

    const next: string[] = [];
    if (preset === "active_tiffins" || preset === "all_deliveries") {
      for (const o of tiffinOrders) {
        if (
          (o.delivery_status || "active") === "active" &&
          o.delivery_address.trim()
        ) {
          next.push(`tiffin:${o.id}`);
        }
      }
    }
    if (preset === "confirmed_catering" || preset === "all_deliveries") {
      for (const q of cateringQuotes) {
        const eligibleStatus =
          preset === "confirmed_catering"
            ? q.status === "confirmed"
            : q.status === "confirmed" || q.status === "quoted";
        if (
          eligibleStatus &&
          q.fulfillment_type === "delivery" &&
          q.delivery_address.trim()
        ) {
          next.push(`catering:${q.id}`);
        }
      }
    }
    setSelectedStopIds(next);
  }

  function moveSelectedStop(idx: number, dir: -1 | 1) {
    const swap = idx + dir;
    if (swap < 0 || swap >= selectedStopIds.length) return;
    setSelectedStopIds((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[swap];
      next[swap] = temp;
      return next;
    });
  }

  function handleSortByNeighborhood() {
    const sorted = sortStopsByNeighborhood(orderedSelectedStops);
    setSelectedStopIds(sorted.map((s) => s.id));
    onNotify("success", "Stops grouped by postal code & city!");
  }

  async function handleSaveSettings() {
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: KitchenSettings;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not save settings.");
      }
      if (data.settings) setSettings(data.settings);
      onNotify("success", "Kitchen route settings saved.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setIsSavingSettings(false);
    }
  }

  async function handleStatusUpdate(
    kind: "tiffin" | "catering",
    id: string,
    newStatus: string
  ) {
    const patch =
      kind === "tiffin"
        ? { delivery_status: newStatus as TiffinDeliveryStatus }
        : { status: newStatus as CateringQuoteStatus };

    if (kind === "tiffin") {
      setTiffinOrders((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, delivery_status: newStatus as TiffinDeliveryStatus }
            : o
        )
      );
    } else {
      setCateringQuotes((prev) =>
        prev.map((q) =>
          q.id === id ? { ...q, status: newStatus as CateringQuoteStatus } : q
        )
      );
    }

    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, patch }),
      });
      if (!res.ok) throw new Error("Failed updating status.");
      onNotify("success", "Order status updated.");
    } catch {
      onNotify("error", "Could not persist status change.");
    }
  }

  async function handleSaveOrderEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;

    const patch =
      editingOrder.kind === "tiffin"
        ? {
            customer_name: editingOrder.customer_name,
            customer_phone: editingOrder.customer_phone,
            delivery_address: editingOrder.delivery_address,
            delivery_notes: editingOrder.notes,
          }
        : {
            customer_name: editingOrder.customer_name,
            customer_phone: editingOrder.customer_phone,
            delivery_address: editingOrder.delivery_address,
            notes: editingOrder.notes,
          };

    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: editingOrder.kind,
          id: editingOrder.id,
          patch,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Update failed.");

      if (editingOrder.kind === "tiffin") {
        setTiffinOrders((prev) =>
          prev.map((o) =>
            o.id === editingOrder.id
              ? {
                  ...o,
                  customer_name: editingOrder.customer_name,
                  customer_phone: editingOrder.customer_phone,
                  delivery_address: editingOrder.delivery_address,
                  delivery_notes: editingOrder.notes,
                }
              : o
          )
        );
      } else {
        setCateringQuotes((prev) =>
          prev.map((q) =>
            q.id === editingOrder.id
              ? {
                  ...q,
                  customer_name: editingOrder.customer_name,
                  customer_phone: editingOrder.customer_phone,
                  delivery_address: editingOrder.delivery_address,
                  notes: editingOrder.notes,
                }
              : q
          )
        );
      }
      setEditingOrder(null);
      onNotify("success", "Customer address & details updated.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Could not save edits."
      );
    }
  }

  async function handleDeleteOrder(kind: "tiffin" | "catering", id: string) {
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id }),
      });
      if (!res.ok) throw new Error("Delete failed");

      const stopKey = `${kind}:${id}`;
      setSelectedStopIds((prev) => prev.filter((s) => s !== stopKey));

      if (kind === "tiffin") {
        setTiffinOrders((prev) => prev.filter((o) => o.id !== id));
      } else {
        setCateringQuotes((prev) => prev.filter((q) => q.id !== id));
      }
      onNotify("success", "Record removed.");
    } catch {
      onNotify("error", "Failed to delete record.");
    }
  }

  async function handleCreateManualOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!manualName.trim() || !manualPhone.trim()) return;
    setIsAddingManual(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: manualKind,
          customerName: manualName.trim(),
          customerPhone: manualPhone.trim(),
          customerEmail: manualEmail.trim(),
          deliveryAddress: manualAddress.trim(),
          notes: manualNotes.trim(),
          planType: manualPlanType,
          size: manualSize,
          duration: manualDuration,
          nonVegPro: manualNonVegPro,
          weekLabel: activeWeekLabel,
          fulfillmentType: manualFulfillment,
          eventDate: manualEventDate,
          guestCount: manualGuests,
          traysSummary: manualTraysSummary.trim(),
          cateringStatus: "confirmed",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        kind?: "tiffin" | "catering";
        record?: TiffinOrderRecord | CateringQuoteRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error || "Could not add order.");
      }

      if (data.kind === "tiffin") {
        const rec = data.record as TiffinOrderRecord;
        setTiffinOrders((prev) => [rec, ...prev]);
        if (rec.delivery_address.trim()) {
          setSelectedStopIds((prev) => [`tiffin:${rec.id}`, ...prev]);
        }
      } else {
        const rec = data.record as CateringQuoteRecord;
        setCateringQuotes((prev) => [rec, ...prev]);
        if (rec.fulfillment_type === "delivery" && rec.delivery_address.trim()) {
          setSelectedStopIds((prev) => [`catering:${rec.id}`, ...prev]);
        }
      }

      setManualName("");
      setManualPhone("");
      setManualEmail("");
      setManualAddress("");
      setManualNotes("");
      setManualTraysSummary("");
      setShowManualModal(false);
      onNotify("success", "Manual customer order added & queued for routing!");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to add order."
      );
    } finally {
      setIsAddingManual(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Type",
      "Customer Name",
      "Phone",
      "Email",
      "Address",
      "Order Summary",
      "Status",
      "Notes",
      "Created At",
    ];
    const escape = (v: string) => `"${(v || "").replace(/"/g, '""')}"`;
    const rows = [
      ...tiffinOrders.map((o) =>
        [
          "Tiffin",
          o.customer_name,
          o.customer_phone,
          o.customer_email,
          o.delivery_address,
          formatTiffinSummary(o),
          o.delivery_status || "active",
          o.delivery_notes || "",
          o.created_at,
        ]
          .map(escape)
          .join(",")
      ),
      ...cateringQuotes.map((q) =>
        [
          "Catering Quote",
          q.customer_name,
          q.customer_phone,
          q.customer_email,
          q.delivery_address,
          q.trays_summary,
          q.status,
          q.notes,
          q.created_at,
        ]
          .map(escape)
          .join(",")
      ),
    ];

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `royal-bawarchi-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("success", "Customer & order list exported as CSV.");
  }

  const activeTiffinsCount = tiffinOrders.filter(
    (o) => (o.delivery_status || "active") === "active"
  ).length;
  const openCateringCount = cateringQuotes.filter(
    (q) => q.status === "quoted" || q.status === "confirmed"
  ).length;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/6">
          <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
            Total Customers
          </p>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">
            {uniqueCustomers.length}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            Tiffins + WhatsApp Quotes
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/6">
          <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
            Active Tiffins
          </p>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">
            {activeTiffinsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            Tue &amp; Fri deliveries
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/6">
          <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
            Catering Quotes
          </p>
          <p className="mt-1 text-2xl font-extrabold text-gold-600">
            {openCateringCount}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            {cateringQuotes.length} total logged
          </p>
        </div>

        <div className="rounded-2xl bg-navy-900 p-4 text-white shadow-sm">
          <p className="text-[11px] font-bold tracking-wider text-gold-400 uppercase">
            Driver Route Stops
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {orderedSelectedStops.length}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-300">
            {routeLegs.length === 0
              ? "Select stops to build link"
              : `${routeLegs.length} Google Maps ${routeLegs.length === 1 ? "link" : "links"} ready`}
          </p>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* ================= LEFT: CUSTOMERS & ORDERS DIRECTORY ================= */}
        <div className="space-y-4 xl:col-span-7">
          <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  Customers, Tiffin Orders &amp; WhatsApp Quotes
                </h2>
                <p className="text-xs text-neutral-500">
                  Check any delivery orders below to add their addresses directly
                  into the Google Maps Driver Route Builder.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-cream-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-navy-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Manual Order
                </button>
              </div>
            </div>

            {/* Filter Pills + Search */}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: "all",
                      label: `All (${tiffinOrders.length + cateringQuotes.length})`,
                    },
                    { id: "tiffin", label: `Tiffins (${tiffinOrders.length})` },
                    {
                      id: "catering",
                      label: `Catering Quotes (${cateringQuotes.length})`,
                    },
                    {
                      id: "customers",
                      label: `Customers (${uniqueCustomers.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewFilter(tab.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      viewFilter === tab.id
                        ? "bg-navy-900 text-white"
                        : "bg-cream-100 text-neutral-600 hover:bg-cream-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, city..."
                  className="w-full rounded-xl border border-neutral-200 bg-cream-50 py-2 pr-3 pl-8 text-xs outline-none focus:border-navy-900 focus:bg-white"
                />
              </div>
            </div>

            {/* Quick Route Presets */}
            {viewFilter !== "customers" && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-cream-50 p-3 ring-1 ring-black/5">
                <span className="text-[11px] font-bold tracking-wide text-navy-900 uppercase">
                  Quick Route Select:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset("active_tiffins")}
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-navy-900 ring-1 ring-black/10 hover:bg-navy-900 hover:text-white"
                >
                  Active Tiffins
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("confirmed_catering")}
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-gold-600 ring-1 ring-gold-500/30 hover:bg-gold-500 hover:text-white"
                >
                  Confirmed Catering
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("all_deliveries")}
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-uber-600 ring-1 ring-uber-500/30 hover:bg-uber-500 hover:text-white"
                >
                  All Delivery Stops
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("clear")}
                  className="ml-auto text-[11px] font-semibold text-neutral-500 hover:text-red-600"
                >
                  Clear All
                </button>
              </div>
            )}

            {/* List Body */}
            <div className="mt-4 space-y-3">
              {viewFilter === "customers" ? (
                uniqueCustomers.length > 0 ? (
                  uniqueCustomers.map((c) => {
                    const waDigits = c.phone.replace(/\D+/g, "");
                    return (
                      <div
                        key={`${c.name}-${c.phone}-${c.email}`}
                        className="flex flex-col justify-between gap-3 rounded-2xl bg-cream-50 p-4 ring-1 ring-black/6 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Users className="h-4 w-4 text-navy-900" />
                            <h4 className="text-sm font-bold text-navy-900">
                              {c.name}
                            </h4>
                            {c.tiffinCount > 0 && (
                              <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold text-white">
                                {c.tiffinCount} Tiffin
                              </span>
                            )}
                            {c.cateringCount > 0 && (
                              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-gold-600">
                                {c.cateringCount} Catering
                              </span>
                            )}
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-600">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" />
                            <span className="truncate">
                              {c.address || "No delivery address on file"}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            {c.phone}
                            {c.email ? ` • ${c.email}` : ""}
                          </p>
                        </div>

                        {waDigits.length >= 10 && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-uber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-uber-600"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="py-10 text-center text-xs text-neutral-500">
                    No customers match your search.
                  </p>
                )
              ) : combinedOrders.length > 0 ? (
                combinedOrders.map((entry) => {
                  const isTiffin = entry.kind === "tiffin";
                  const stopKey = `${entry.kind}:${entry.record.id}`;
                  const isPickup =
                    !isTiffin && entry.record.fulfillment_type === "pickup";
                  const hasAddress =
                    !isPickup && entry.record.delivery_address.trim().length > 0;
                  const isSelected = selectedStopIds.includes(stopKey);
                  const stopOrderIndex = selectedStopIds.indexOf(stopKey);
                  const waDigits = entry.record.customer_phone.replace(
                    /\D+/g,
                    ""
                  );

                  return (
                    <div
                      key={stopKey}
                      className={`rounded-2xl p-4 transition ring-1 ${
                        isSelected
                          ? "bg-uber-100/40 ring-uber-500/60"
                          : "bg-cream-50 ring-black/6"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Route Checkbox */}
                        <button
                          type="button"
                          disabled={!hasAddress}
                          onClick={() => toggleStopSelection(stopKey)}
                          title={
                            hasAddress
                              ? "Include in Google Maps Driver Route"
                              : "Pickup / No delivery address"
                          }
                          className="mt-0.5 shrink-0 text-navy-900 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5 text-uber-600" />
                          ) : (
                            <Square className="h-5 w-5 text-neutral-400" />
                          )}
                        </button>

                        {/* Order Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                  isTiffin
                                    ? "bg-navy-900 text-white"
                                    : "bg-gold-500 text-white"
                                }`}
                              >
                                {isTiffin ? (
                                  <UtensilsCrossed className="h-3 w-3" />
                                ) : (
                                  <ChefHat className="h-3 w-3" />
                                )}
                                {isTiffin ? "Tiffin" : "Catering Quote"}
                              </span>

                              <h4 className="text-sm font-bold text-navy-900">
                                {entry.record.customer_name}
                              </h4>

                              {isSelected && (
                                <span className="rounded-full bg-uber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  Stop #{stopOrderIndex + 1}
                                </span>
                              )}
                            </div>

                            {/* Live Status Selector */}
                            <select
                              aria-label={`Status for ${entry.record.customer_name}`}
                              value={
                                isTiffin
                                  ? entry.record.delivery_status || "active"
                                  : entry.record.status
                              }
                              onChange={(e) =>
                                handleStatusUpdate(
                                  entry.kind,
                                  entry.record.id,
                                  e.target.value
                                )
                              }
                              className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy-900 outline-none focus:border-navy-900"
                            >
                              {isTiffin ? (
                                <>
                                  <option value="active">Active Route</option>
                                  <option value="delivered">Delivered</option>
                                  <option value="paused">Paused</option>
                                  <option value="cancelled">Cancelled</option>
                                </>
                              ) : (
                                <>
                                  <option value="quoted">Quoted (WhatsApp)</option>
                                  <option value="confirmed">Confirmed Order</option>
                                  <option value="delivered">Delivered</option>
                                  <option value="cancelled">Cancelled</option>
                                </>
                              )}
                            </select>
                          </div>

                          {/* Order Summary */}
                          <p className="mt-1.5 text-xs font-semibold text-navy-900">
                            {isTiffin
                              ? `${formatTiffinSummary(entry.record)} — $${(entry.record.total_amount_cents / 100).toFixed(2)}`
                              : entry.record.trays_summary}
                          </p>

                          {/* Event Date / Guests for Catering */}
                          {!isTiffin &&
                            (entry.record.event_date ||
                              entry.record.guest_count) && (
                              <p className="mt-1 flex items-center gap-2 text-[11px] font-medium text-gold-600">
                                <CalendarDays className="h-3 w-3" />
                                {entry.record.event_date && (
                                  <span>Event: {entry.record.event_date}</span>
                                )}
                                {entry.record.guest_count && (
                                  <span>
                                    • {entry.record.guest_count} guests
                                  </span>
                                )}
                              </p>
                            )}

                          {/* Delivery Address */}
                          <div className="mt-1.5 flex items-start gap-1.5 text-xs text-neutral-700">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
                            <span>
                              {isPickup
                                ? "Kitchen Pickup (not added to driver route)"
                                : entry.record.delivery_address ||
                                  "Missing delivery address"}
                            </span>
                          </div>

                          {/* Phone + Notes */}
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-neutral-500">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {entry.record.customer_phone}
                            </span>
                            {entry.record.customer_email && (
                              <span>{entry.record.customer_email}</span>
                            )}
                          </div>

                          {(isTiffin
                            ? entry.record.delivery_notes
                            : entry.record.notes) && (
                            <p className="mt-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-neutral-600 ring-1 ring-black/5">
                              <strong>Note:</strong>{" "}
                              {isTiffin
                                ? entry.record.delivery_notes
                                : entry.record.notes}
                            </p>
                          )}

                          {/* Quick Action Row */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {waDigits.length >= 10 && (
                              <a
                                href={`https://wa.me/${waDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-uber-100 px-2.5 py-1 text-[11px] font-bold text-uber-600 hover:bg-uber-500 hover:text-white"
                              >
                                <MessageCircle className="h-3 w-3" />
                                WhatsApp
                              </a>
                            )}
                            {hasAddress && (
                              <button
                                type="button"
                                onClick={() =>
                                  copyToClipboard(
                                    `addr-${stopKey}`,
                                    entry.record.delivery_address,
                                    "Address"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 ring-1 ring-black/10 hover:bg-neutral-100"
                              >
                                <ClipboardCopy className="h-3 w-3" />
                                Copy Address
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setEditingOrder({
                                  kind: entry.kind,
                                  id: entry.record.id,
                                  customer_name: entry.record.customer_name,
                                  customer_phone: entry.record.customer_phone,
                                  delivery_address:
                                    entry.record.delivery_address,
                                  notes: isTiffin
                                    ? entry.record.delivery_notes || ""
                                    : entry.record.notes || "",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-900 ring-1 ring-black/10 hover:bg-navy-900 hover:text-white"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteOrder(entry.kind, entry.record.id)
                              }
                              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-neutral-300 py-10 text-center text-xs text-neutral-500">
                  No orders or WhatsApp quotes yet. New customer orders and
                  catering quotes appear here automatically.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT: MULTI-STOP GOOGLE MAPS DRIVER ROUTE BUILDER ================= */}
        <div className="xl:col-span-5">
          <div className="sticky top-20 space-y-4 rounded-3xl bg-white p-5 shadow-md ring-1 ring-navy-900/10">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Route className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-serif text-lg font-bold text-navy-900">
                    Google Maps Driver Route
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Auto-loads every selected stop into Google Maps with 1 tap.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-uber-100 px-3 py-1 text-xs font-extrabold text-uber-600">
                {orderedSelectedStops.length}{" "}
                {orderedSelectedStops.length === 1 ? "Stop" : "Stops"}
              </span>
            </div>

            {/* Kitchen Starting Point & Driver Number */}
            <div className="space-y-3 rounded-2xl bg-cream-50 p-3.5 ring-1 ring-black/5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-navy-900 uppercase">
                  Interac Payment &amp; Kitchen Route Settings
                </span>
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={handleSaveSettings}
                  className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-3 py-1 text-[11px] font-bold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {isSavingSettings ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  Save
                </button>
              </div>

              <div className="rounded-xl border border-gold-500/30 bg-gold-100/45 p-3">
                <label className="mb-1 block text-[11px] font-bold text-navy-900">
                  Interac e-Transfer Email (Shown Live on Customer Tiffin Checkout)
                </label>
                <input
                  type="email"
                  value={settings.interac_email || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      interac_email: e.target.value,
                    })
                  }
                  placeholder="ahmedkhanmohammed6@gmail.com"
                  className="w-full rounded-xl border border-gold-500/40 bg-white px-3 py-2 text-xs font-semibold text-navy-900 outline-none focus:border-navy-900"
                />
                <p className="mt-1 text-[10px] text-neutral-600">
                  Edit anytime &amp; click Save — customers immediately see the
                  updated Interac e-Transfer email on the website.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                  Kitchen Starting Address (leave blank to start from driver&apos;s
                  GPS)
                </label>
                <input
                  type="text"
                  value={settings.kitchen_origin_address}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      kitchen_origin_address: e.target.value,
                    })
                  }
                  placeholder="e.g. 123 Kitchen Rd, Mississauga, ON"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none focus:border-navy-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                    Driver WhatsApp (Optional)
                  </label>
                  <input
                    type="tel"
                    value={settings.driver_whatsapp_number}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        driver_whatsapp_number: e.target.value,
                      })
                    }
                    placeholder="e.g. 14375550199"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                    Dispatch Label
                  </label>
                  <input
                    type="text"
                    value={routeTitle}
                    onChange={(e) => setRouteTitle(e.target.value)}
                    placeholder="e.g. Tuesday Run"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                <input
                  type="checkbox"
                  checked={returnToKitchen}
                  onChange={(e) => setReturnToKitchen(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
                <span>End route back at Kitchen starting address</span>
              </label>
            </div>

            {/* Ordered Stop List */}
            {orderedSelectedStops.length > 0 ? (
              <>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                      Stop Sequence
                    </span>
                    <button
                      type="button"
                      onClick={handleSortByNeighborhood}
                      className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold text-gold-600 transition hover:bg-gold-500 hover:text-white"
                    >
                      <ArrowUpDown className="h-3 w-3" />
                      Group by City / Postal Code
                    </button>
                  </div>

                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {orderedSelectedStops.map((stop, idx) => (
                      <div
                        key={stop.id}
                        className="flex items-center gap-2 rounded-xl bg-cream-50 px-2.5 py-2 text-xs ring-1 ring-black/5"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-navy-900">
                            {stop.customerName}
                          </p>
                          <p className="truncate text-[11px] text-neutral-500">
                            {stop.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSelectedStop(idx, -1)}
                            className="rounded p-1 text-neutral-500 hover:bg-white disabled:opacity-30"
                            title="Move stop earlier"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedSelectedStops.length - 1}
                            onClick={() => moveSelectedStop(idx, 1)}
                            className="rounded p-1 text-neutral-500 hover:bg-white disabled:opacity-30"
                            title="Move stop later"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStopSelection(stop.id)}
                            className="rounded p-1 text-red-500 hover:bg-red-50"
                            title="Remove from route"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Auto-Batching Notice if > 1 Leg */}
                {routeLegs.length > 1 && (
                  <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-900 ring-1 ring-amber-200">
                    Google Maps mobile supports max 9 stops per link. Your{" "}
                    <strong>{orderedSelectedStops.length} stops</strong> were
                    automatically chained into{" "}
                    <strong>{routeLegs.length} sequential route links</strong>{" "}
                    so zero addresses get dropped.
                  </div>
                )}

                {/* Generated Google Maps Link Cards */}
                <div className="space-y-3">
                  {routeLegs.map((leg) => (
                    <div
                      key={leg.legNumber}
                      className="rounded-2xl border border-navy-900/15 bg-navy-950 p-4 text-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-400">
                          <Navigation className="h-3.5 w-3.5" />
                          {leg.totalLegs > 1
                            ? `Route Leg ${leg.legNumber} of ${leg.totalLegs} (${leg.stops.length} stops)`
                            : `Google Maps Route (${leg.stops.length} ${leg.stops.length === 1 ? "stop" : "stops"})`}
                        </span>
                        <span className="text-[10px] font-semibold text-neutral-300">
                          Driving • iOS &amp; Android
                        </span>
                      </div>

                      <p className="mt-1.5 truncate text-[11px] text-neutral-300">
                        Start: {leg.startLabel} → End: {leg.endLabel}
                      </p>

                      {/* Link Preview Box */}
                      <div className="mt-2.5 truncate rounded-xl bg-white/10 px-3 py-2 font-mono text-[10px] text-neutral-200">
                        {leg.mapsUrl}
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              `leg-${leg.legNumber}`,
                              leg.mapsUrl,
                              leg.totalLegs > 1
                                ? `Route Leg ${leg.legNumber} link`
                                : "Google Maps Route link"
                            )
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-gold-100"
                        >
                          {copiedKey === `leg-${leg.legNumber}` ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-uber-600" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="h-3.5 w-3.5" />
                              Copy Maps Link
                            </>
                          )}
                        </button>

                        <a
                          href={leg.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
                        >
                          <span>Open in Maps</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Full Driver Dispatch Actions (Links + Customer Stop Manifest) */}
                <div className="space-y-2 border-t border-neutral-100 pt-3">
                  <a
                    href={buildDriverWhatsAppUrl(
                      settings.driver_whatsapp_number,
                      dispatchMessage
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-5 py-3 text-xs font-bold text-white shadow-md shadow-uber-500/20 transition hover:bg-uber-600 sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Send Route &amp; Stop Sheet to Driver (WhatsApp)</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        "full-dispatch",
                        dispatchMessage,
                        "Full driver dispatch sheet"
                      )
                    }
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-cream-50 px-4 py-2.5 text-xs font-bold text-navy-900 transition hover:bg-cream-100"
                  >
                    {copiedKey === "full-dispatch" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-uber-600" />
                        Copied Dispatch Sheet!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5" />
                        Copy Full Dispatch Sheet (Links + Names &amp; Phones)
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-neutral-200 bg-cream-50 p-8 text-center">
                <Truck className="mx-auto h-8 w-8 text-neutral-400" />
                <p className="mt-2.5 text-xs font-bold text-navy-900">
                  No delivery stops selected yet
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  Check customers on the left (or click &ldquo;Active
                  Tiffins&rdquo;) to instantly generate a multi-stop Google Maps
                  driver link.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= EDIT ORDER ADDRESS MODAL ================= */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <h3 className="font-serif text-lg font-bold text-navy-900">
                Edit Customer Delivery Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveOrderEdits} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={editingOrder.customer_name}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      customer_name: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Phone / WhatsApp
                </label>
                <input
                  type="text"
                  required
                  value={editingOrder.customer_phone}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      customer_phone: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Delivery Address (used for Google Maps)
                </label>
                <input
                  type="text"
                  required
                  value={editingOrder.delivery_address}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      delivery_address: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Driver / Kitchen Notes
                </label>
                <textarea
                  rows={2}
                  value={editingOrder.notes}
                  onChange={(e) =>
                    setEditingOrder({ ...editingOrder, notes: e.target.value })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MANUAL ORDER ENTRY MODAL ================= */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-navy-900">
                  Add Manual Customer Order
                </h3>
                <p className="text-xs text-neutral-500">
                  Record a phone or direct WhatsApp order for driver routing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateManualOrder}
              className="max-h-[80vh] space-y-4 overflow-y-auto p-6"
            >
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-cream-100 p-1">
                <button
                  type="button"
                  onClick={() => setManualKind("tiffin")}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    manualKind === "tiffin"
                      ? "bg-navy-900 text-white"
                      : "text-neutral-600"
                  }`}
                >
                  Tiffin Subscription
                </button>
                <button
                  type="button"
                  onClick={() => setManualKind("catering")}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    manualKind === "catering"
                      ? "bg-navy-900 text-white"
                      : "text-neutral-600"
                  }`}
                >
                  Catering Order
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Customer Name *"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
                <input
                  type="tel"
                  required
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  placeholder="Phone / WhatsApp *"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <input
                type="text"
                required={manualKind === "tiffin" || manualFulfillment === "delivery"}
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                placeholder="Full Delivery Address (Street, City, Postal Code) *"
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
              />

              <input
                type="email"
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="Email (Optional)"
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
              />

              {manualKind === "tiffin" ? (
                <div className="grid grid-cols-3 gap-2.5">
                  <select
                    value={manualPlanType}
                    onChange={(e) =>
                      setManualPlanType(e.target.value as TiffinPlanType)
                    }
                    className="rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="full_meal">Full Meal</option>
                    <option value="curry_only">Curry Only</option>
                  </select>
                  <select
                    value={manualSize}
                    onChange={(e) =>
                      setManualSize(e.target.value as TiffinSize)
                    }
                    className="rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="large">Large</option>
                    <option value="medium">Medium</option>
                  </select>
                  <select
                    value={manualDuration}
                    onChange={(e) =>
                      setManualDuration(e.target.value as TiffinDuration)
                    }
                    className="rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                  <label className="col-span-3 flex items-center gap-2 text-xs font-bold text-navy-900">
                    <input
                      type="checkbox"
                      checked={manualNonVegPro}
                      onChange={(e) => setManualNonVegPro(e.target.checked)}
                      className="h-4 w-4 accent-navy-900"
                    />
                    Include Non-Veg Pro Upgrade
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={manualTraysSummary}
                    onChange={(e) => setManualTraysSummary(e.target.value)}
                    placeholder="Trays (e.g. 2 Large Chicken Biryani, 1 Medium Haleem) *"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                  <div className="grid grid-cols-3 gap-2.5">
                    <select
                      value={manualFulfillment}
                      onChange={(e) =>
                        setManualFulfillment(e.target.value as FulfillmentType)
                      }
                      className="rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold"
                    >
                      <option value="delivery">Delivery</option>
                      <option value="pickup">Pickup</option>
                    </select>
                    <input
                      type="date"
                      value={manualEventDate}
                      onChange={(e) => setManualEventDate(e.target.value)}
                      className="rounded-xl border border-neutral-200 px-2.5 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={manualGuests}
                      onChange={(e) => setManualGuests(e.target.value)}
                      placeholder="Guests"
                      className="rounded-xl border border-neutral-200 px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Delivery instructions or notes..."
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
              />

              <div className="flex justify-end gap-2 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingManual}
                  className="inline-flex items-center gap-1.5 rounded-full bg-uber-500 px-5 py-2 text-xs font-bold text-white hover:bg-uber-600 disabled:opacity-60"
                >
                  {isAddingManual && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save &amp; Add to Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
