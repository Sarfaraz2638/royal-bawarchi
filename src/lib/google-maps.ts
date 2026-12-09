import type { DeliveryStop } from "./types";

/**
 * Google Maps mobile apps reliably accept up to 9 customer stops per URL
 * (origin + up to 8 waypoints + destination). When returning to kitchen on
 * the same leg, we cap at 8 customer stops so total waypoints never exceed 8.
 */
export const MAX_STOPS_PER_LEG = 9;

export interface DriverRouteLeg {
  legNumber: number;
  totalLegs: number;
  startLabel: string;
  endLabel: string;
  stops: DeliveryStop[];
  mapsUrl: string;
}

function cleanAddress(addr: string): string {
  return addr.trim().replace(/\s+/g, " ");
}

export function buildSingleGoogleMapsUrl(params: {
  origin?: string;
  stops: DeliveryStop[];
  returnToOrigin?: boolean;
}): string {
  const validStops = params.stops
    .map((s) => cleanAddress(s.address))
    .filter(Boolean);

  if (validStops.length === 0) return "";

  const origin = params.origin ? cleanAddress(params.origin) : "";
  const returnToOrigin = Boolean(params.returnToOrigin && origin);

  const query = new URLSearchParams();
  query.set("api", "1");
  query.set("travelmode", "driving");

  if (origin) {
    query.set("origin", origin);
  }

  if (returnToOrigin) {
    query.set("destination", origin);
    if (validStops.length > 0) {
      query.set("waypoints", validStops.join("|"));
    }
  } else if (validStops.length === 1) {
    query.set("destination", validStops[0]);
  } else {
    const destination = validStops[validStops.length - 1];
    const waypoints = validStops.slice(0, -1);
    query.set("destination", destination);
    if (waypoints.length > 0) {
      query.set("waypoints", waypoints.join("|"));
    }
  }

  return `https://www.google.com/maps/dir/?${query.toString()}`;
}

export function buildDriverRouteLegs(params: {
  kitchenOrigin?: string;
  stops: DeliveryStop[];
  returnToKitchen?: boolean;
}): DriverRouteLeg[] {
  const validStops = params.stops.filter((s) => cleanAddress(s.address).length > 0);
  if (validStops.length === 0) return [];

  const kitchenOrigin = params.kitchenOrigin
    ? cleanAddress(params.kitchenOrigin)
    : "";
  const chunkSize = params.returnToKitchen && kitchenOrigin ? 8 : MAX_STOPS_PER_LEG;

  const chunks: DeliveryStop[][] = [];
  for (let i = 0; i < validStops.length; i += chunkSize) {
    chunks.push(validStops.slice(i, i + chunkSize));
  }

  const totalLegs = chunks.length;

  return chunks.map((chunk, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === totalLegs - 1;
    const prevStop = idx > 0 ? chunks[idx - 1][chunks[idx - 1].length - 1] : null;

    const legOrigin = isFirst
      ? kitchenOrigin
      : prevStop
        ? cleanAddress(prevStop.address)
        : kitchenOrigin;

    const shouldReturn = Boolean(isLast && params.returnToKitchen && kitchenOrigin);
    const mapsUrl = buildSingleGoogleMapsUrl({
      origin: legOrigin || undefined,
      stops: chunk,
      returnToOrigin: shouldReturn,
    });

    const startLabel = isFirst
      ? kitchenOrigin || "Driver's Current GPS Location"
      : `Continue from Stop ${idx * chunkSize} (${prevStop?.customerName || "Previous Stop"})`;

    const endLabel = shouldReturn
      ? `Return to Kitchen (${kitchenOrigin})`
      : chunk[chunk.length - 1].customerName;

    return {
      legNumber: idx + 1,
      totalLegs,
      startLabel,
      endLabel,
      stops: chunk,
      mapsUrl,
    };
  });
}

function extractGroupingKey(address: string): string {
  const normalized = address.toUpperCase();
  // Match Canadian postal code (e.g. L5B 3C2)
  const caMatch = normalized.match(/\b([A-Z]\d[A-Z])\s?\d[A-Z]\d\b/);
  if (caMatch) return `0-${caMatch[1]}`;

  // Match 5-digit US ZIP code
  const usMatch = normalized.match(/\b(\d{5})(?:-\d{4})?\b/);
  if (usMatch) return `1-${usMatch[1]}`;

  // Fall back to city segment (usually second-to-last comma segment)
  const parts = normalized
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return `2-${parts[parts.length - 2]}`;
  }
  return `3-${normalized}`;
}

export function sortStopsByNeighborhood(stops: DeliveryStop[]): DeliveryStop[] {
  return [...stops].sort((a, b) =>
    extractGroupingKey(a.address).localeCompare(extractGroupingKey(b.address))
  );
}

export function buildDriverDispatchMessage(params: {
  legs: DriverRouteLeg[];
  routeTitle?: string;
  kitchenOrigin?: string;
}): string {
  const { legs, routeTitle, kitchenOrigin } = params;
  const totalStops = legs.reduce((sum, leg) => sum + leg.stops.length, 0);

  const lines: string[] = [
    `Royal Bawarchi — Delivery Route Dispatch`,
    routeTitle ? `Batch: ${routeTitle}` : "",
    `Total Stops: ${totalStops}${legs.length > 1 ? ` (${legs.length} Google Maps route legs)` : ""}`,
    kitchenOrigin ? `Start: ${kitchenOrigin}` : "Start: Your Current GPS Location",
    "",
  ].filter((l) => l !== undefined);

  let stopCounter = 1;
  for (const leg of legs) {
    if (legs.length > 1) {
      lines.push(
        `--- ROUTE LEG ${leg.legNumber} OF ${leg.totalLegs} (${leg.stops.length} stops) ---`
      );
    }
    lines.push(`Google Maps Link:`);
    lines.push(leg.mapsUrl);
    lines.push("");

    for (const stop of leg.stops) {
      lines.push(
        `${stopCounter}. ${stop.customerName} (${stop.orderKind === "tiffin" ? "Tiffin" : "Catering"})`
      );
      lines.push(`   Address: ${stop.address}`);
      if (stop.customerPhone) {
        lines.push(`   Phone: ${stop.customerPhone}`);
      }
      lines.push(`   Order: ${stop.orderSummary}`);
      if (stop.notes.trim()) {
        lines.push(`   Note: ${stop.notes.trim()}`);
      }
      stopCounter++;
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}

export function buildDriverWhatsAppUrl(
  driverPhone: string | undefined,
  dispatchMessage: string
): string {
  const digits = (driverPhone || "").replace(/\D+/g, "");
  const encoded = encodeURIComponent(dispatchMessage);
  if (digits.length >= 10) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
