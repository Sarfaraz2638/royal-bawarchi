const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function ordinal(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function formatMonthDay(date: Date): string {
  return `${MONTHS_SHORT[date.getUTCMonth()]} ${ordinal(date.getUTCDate())}`;
}

export interface DynamicWeekDates {
  week_label: string;
  tuesday_label: string;
  friday_label: string;
}

/**
 * Dynamically computes the active Royal Bawarchi delivery week (Tuesday -> Friday)
 * in America/Toronto local time so the storefront never shows stale hardcoded dates.
 *
 * - Monday through Friday: displays the current week's Tuesday & Friday.
 * - Saturday & Sunday: automatically advances to the upcoming week's Tuesday & Friday.
 */
export function getDynamicDeliveryWeek(now: Date = new Date()): DynamicWeekDates {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === "year")?.value || now.getFullYear());
  const month = Number(parts.find((p) => p.type === "month")?.value || now.getMonth() + 1);
  const day = Number(parts.find((p) => p.type === "day")?.value || now.getDate());

  const localMidnightUtc = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = localMidnightUtc.getUTCDay(); // 0=Sun, 1=Mon, 2=Tue, ..., 6=Sat

  // Compute offset in days from today to the target Tuesday
  let daysToTuesday: number;
  if (dayOfWeek === 6) {
    // Saturday -> upcoming Tuesday (+3)
    daysToTuesday = 3;
  } else if (dayOfWeek === 0) {
    // Sunday -> upcoming Tuesday (+2)
    daysToTuesday = 2;
  } else {
    // Monday (1) -> +1, Tuesday (2) -> 0, Wed (3) -> -1, Thu (4) -> -2, Fri (5) -> -3
    daysToTuesday = 2 - dayOfWeek;
  }

  const tuesday = new Date(localMidnightUtc);
  tuesday.setUTCDate(tuesday.getUTCDate() + daysToTuesday);

  const friday = new Date(tuesday);
  friday.setUTCDate(friday.getUTCDate() + 3);

  const tueText = formatMonthDay(tuesday);
  const friText = formatMonthDay(friday);

  return {
    week_label: `${tueText} – ${friText}`,
    tuesday_label: `Tuesday, ${tueText} • Weekdays`,
    friday_label: `Friday, ${friText} • Weekends`,
  };
}
