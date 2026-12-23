import { bookingRules, bookingUtcOffset, type BookingPackage } from "@/content/booking";

// Which slots a package offers on which days, in Thai time. Pure functions, so the
// server's availability and its re-check before a booking give the same answer.

export type Interval = { start: Date; end: Date };
export type Slot = { start: string; available: boolean };

const minute = 60_000;
const day = 24 * 60 * minute;
const offsetMinutes = 7 * 60;

// "2026-12-24" for the Thai calendar day that `date` falls on.
export function thaiDateKey(date: Date): string {
  return new Date(date.getTime() + offsetMinutes * minute).toISOString().slice(0, 10);
}

// The instant a Thai wall-clock time happens: "2026-12-24", "13:00".
export function thaiInstant(dateKey: string, time: string): Date {
  return new Date(`${dateKey}T${time}:00${bookingUtcOffset}`);
}

export function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(thaiInstant(value, "00:00").getTime());
}

export function isMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

// Every Thai date in a month ("2026-12" -> "2026-12-01" … "2026-12-31").
export function monthDates(monthKey: string): string[] {
  const [year, month] = monthKey.split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: days }, (_, index) => `${monthKey}-${String(index + 1).padStart(2, "0")}`);
}

// The first and last moment bookings may start, from `now`.
export function bookingWindow(now: Date): Interval {
  return {
    start: new Date(now.getTime() + bookingRules.minNoticeHours * 60 * minute),
    end: new Date(now.getTime() + bookingRules.maxDaysAhead * day),
  };
}

function weekday(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

// The appointment itself, as it goes in the calendar.
export function appointmentInterval(pkg: BookingPackage, start: Date): Interval {
  return { start, end: new Date(start.getTime() + pkg.durationMinutes * minute) };
}

// The appointment and the buffer around it, which must all be free.
function neededInterval(pkg: BookingPackage, start: Date): Interval {
  const buffer = pkg.bufferMinutes * minute;
  return {
    start: new Date(start.getTime() - buffer),
    end: new Date(start.getTime() + pkg.durationMinutes * minute + buffer),
  };
}

// The package's slots on one day, each marked free or taken. Days the club is closed
// or outside the booking window have none.
export function slotsForDate(pkg: BookingPackage, dateKey: string, busy: readonly Interval[], now: Date): Slot[] {
  if (!bookingRules.openWeekdays.some((open) => open === weekday(dateKey))) return [];
  const window = bookingWindow(now);
  return pkg.startTimes
    .map((time) => thaiInstant(dateKey, time))
    .filter((start) => start >= window.start && start <= window.end)
    .map((start) => ({
      start: start.toISOString(),
      available: !busy.some((interval) => overlaps(neededInterval(pkg, start), interval)),
    }));
}

export function isBookableSlot(pkg: BookingPackage, start: Date, busy: readonly Interval[], now: Date): boolean {
  return slotsForDate(pkg, thaiDateKey(start), busy, now).some(
    (slot) => slot.available && slot.start === start.toISOString(),
  );
}
