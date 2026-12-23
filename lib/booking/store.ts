import "server-only";
import { randomInt } from "node:crypto";
import { bookingRules, type BookingPackage } from "@/content/booking";
import { appendSheetRow, calendarBusy, googleConfig, insertCalendarEvent } from "@/lib/booking/google";
import { appointmentInterval, thaiDateKey, type Interval } from "@/lib/booking/schedule";

// Where bookings live: the club's Google Calendar (busy times and holds) and Google Sheet
// (the booking list), or, until those are connected, a demo with made-up busy times
// that keeps holds only in the server's memory.

export type BookingRequest = {
  pkg: BookingPackage;
  start: Date;
  name: string;
  phone: string;
  lineId: string;
  email: string;
  address: string;
  note: string;
};

export type BookingHold = { reference: string; amount: number; start: string };

export function isDemoMode(): boolean {
  return googleConfig() === undefined;
}

const demoHolds: Interval[] = [];

// A well-mixed number from an hour's index, so the demo's busy hours look random.
function scramble(seed: number): number {
  let hash = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

// Made-up busy times for the demo: about one office hour in six (10:00–16:00), the same
// ones on every visit, so the calendar shows what a busy week looks like.
function demoBusy(range: Interval): Interval[] {
  const hourMs = 3_600_000;
  const busy: Interval[] = [];
  for (let time = Math.floor(range.start.getTime() / hourMs) * hourMs; time < range.end.getTime(); time += hourMs) {
    const thaiHour = new Date(time).getUTCHours() + 7;
    if (thaiHour >= 10 && thaiHour <= 16 && scramble(time / hourMs) % 6 === 0) busy.push({ start: new Date(time), end: new Date(time + hourMs) });
  }
  return [...busy, ...demoHolds];
}

export async function busyTimes(range: Interval): Promise<Interval[]> {
  const config = googleConfig();
  return config ? calendarBusy(config, range) : demoBusy(range);
}

// "FS-7K3Q9M": short enough to read out on the phone, without 0/O or 1/I.
function newReference(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return `FS-${Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("")}`;
}

// The amount to transfer: what is due now plus 1–99 satang, so each transfer in the
// bank app can be matched to its booking at a glance.
function uniqueAmount(payNow: number): number {
  return payNow + randomInt(1, 100) / 100;
}

function thaiDateTime(date: Date): string {
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(date);
}

export async function holdBooking(request: BookingRequest): Promise<BookingHold> {
  const reference = newReference();
  const amount = uniqueAmount(request.pkg.payNow);
  const interval = appointmentInterval(request.pkg, request.start);
  const config = googleConfig();

  if (!config) {
    demoHolds.push(interval);
    return { reference, amount, start: request.start.toISOString() };
  }

  const amountText = amount.toLocaleString("th-TH", { minimumFractionDigits: 2 });
  await insertCalendarEvent(config, {
    summary: `[รอชำระ] ${request.pkg.name} · ${request.name} · ${reference}`,
    location: request.address || undefined,
    interval,
    description: [
      `รหัสการจอง: ${reference}`,
      `บริการ: ${request.pkg.name}`,
      `ยอดโอน: ${amountText} บาท (ค่าบริการเต็ม ${request.pkg.price.toLocaleString("th-TH")} บาท)`,
      `ชื่อ: ${request.name}`,
      `โทร: ${request.phone}`,
      `LINE: ${request.lineId}`,
      request.email && `อีเมล: ${request.email}`,
      request.address && `สถานที่: ${request.address}`,
      request.note && `หมายเหตุ: ${request.note}`,
      `ยืนยันคิว: เปลี่ยน [รอชำระ] เป็น [ยืนยันแล้ว] และเปลี่ยนสี`,
      `ยกเลิก: ลบนัดนี้ ช่องเวลาจะว่างทันที (ปล่อยคิวถ้าไม่ชำระภายใน ${bookingRules.holdHours} ชม.)`,
    ]
      .filter((line) => line !== "")
      .join("\n"),
  });

  // The sheet is the list to work from; a failure here must not lose a held slot, so it
  // is logged and the booking still goes through.
  try {
    await appendSheetRow(config, [
      thaiDateTime(new Date()),
      reference,
      "รอชำระ",
      request.pkg.name,
      thaiDateKey(request.start),
      thaiDateTime(request.start),
      amountText,
      request.name,
      request.phone,
      request.lineId,
      request.email,
      request.address,
      request.note,
    ]);
  } catch (error) {
    console.error("Booking sheet row failed", reference, error);
  }

  return { reference, amount, start: request.start.toISOString() };
}
