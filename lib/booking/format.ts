import { bookingTimeZone } from "@/content/booking";

// Dates, times and money as the booking page shows them, in Thai (Buddhist-era years).

const longDate = new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: bookingTimeZone });
const shortDate = new Intl.DateTimeFormat("th-TH", { weekday: "short", day: "numeric", month: "short", timeZone: bookingTimeZone });
const monthTitle = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: bookingTimeZone });

// A date key ("2026-12-24") read as that calendar day, whatever the visitor's own zone.
function noonOf(dateKey: string): Date {
  return new Date(`${dateKey}T12:00:00+07:00`);
}

export function formatLongDate(dateKey: string): string {
  return longDate.format(noonOf(dateKey));
}

export function formatShortDate(dateKey: string): string {
  return shortDate.format(noonOf(dateKey));
}

export function formatMonth(monthKey: string): string {
  return monthTitle.format(new Date(`${monthKey}-15T00:00:00Z`));
}

export function formatTime(iso: string): string {
  return `${time.format(new Date(iso))} น.`;
}

export function formatBaht(amount: number, satang = false): string {
  return `${amount.toLocaleString("th-TH", { minimumFractionDigits: satang ? 2 : 0, maximumFractionDigits: 2 })} บาท`;
}
