import { lineBooking } from "@/content/site";

// The booking page (/booking): its packages, opening hours and copy, kept apart from
// layout so Ohm can change prices and hours without touching components.
//
// MOCKUP DATA (Ohm, 2026-12-21: "เอาแบบ package mockup ไปก่อน เดี๋ยวแก้ไขข้อมูลจริงทีหลัง").
// The packages, prices, deposits, durations and hours below are placeholders until Ohm
// sends the real ones. Only this file needs to change when they do.

export const bookingPath = "/booking";

// Every time on the page and in the calendar is Thai time (UTC+7, no daylight saving).
export const bookingTimeZone = "Asia/Bangkok";
export const bookingUtcOffset = "+07:00";

export type BookingPackage = {
  // Stable id: it is stored with each booking, so keep it once bookings exist.
  id: string;
  name: string;
  summary: string;
  // How long the appointment blocks the calendar, in minutes.
  durationMinutes: number;
  // Full price and what is paid by QR to hold the slot (the same number when paid in full).
  price: number;
  payNow: number;
  // Held at the client's place: the form asks for the address.
  onsite: boolean;
  // Kept free before and after the appointment, for travel or a break.
  bufferMinutes: number;
  // Start times offered for this package (HH:MM, Thai time), before busy times are removed.
  startTimes: readonly string[];
};

export const bookingPackages: readonly BookingPackage[] = [
  {
    id: "physiognomy",
    name: "Personal โหงวเฮ้ง",
    summary: "วิเคราะห์ใบหน้าเฉพาะบุคคล ที่สำนักงานหรือออนไลน์",
    durationMinutes: 60,
    price: 2000,
    payNow: 2000,
    onsite: false,
    bufferMinutes: 0,
    startTimes: ["10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
  },
  {
    id: "sae-ki",
    name: "แซกีเสริมดวง แก้กรรม",
    summary: "พิธีเสริมดวงโดย อ.ดำรงชัย ที่สำนักงาน",
    durationMinutes: 90,
    price: 3500,
    payNow: 3500,
    onsite: false,
    bufferMinutes: 0,
    startTimes: ["10:00", "13:00", "15:00"],
  },
  {
    id: "feng-shui-home",
    name: "ดูฮวงจุ้ยบ้านและสถานที่",
    summary: "อาจารย์ลงพื้นที่ ใช้เวลาประมาณครึ่งวัน",
    durationMinutes: 240,
    price: 15000,
    payNow: 5000,
    onsite: true,
    bufferMinutes: 60,
    startTimes: ["09:00", "13:00"],
  },
];

export const bookingRules = {
  // Days the club takes bookings (0 = Sunday … 6 = Saturday). Mockup: closed on Mondays.
  openWeekdays: [0, 2, 3, 4, 5, 6],
  // Earliest and latest a slot can be booked, counted from now.
  minNoticeHours: 24,
  maxDaysAhead: 60,
  // An unpaid hold is released after this long (done by hand for now; see README).
  holdHours: 24,
} as const;

export const booking = {
  seoTitle: "จองคิวปรึกษา",
  seoDescription: "เลือกบริการ วัน และเวลาที่สะดวก แล้วชำระค่าบริการผ่าน QR เพื่อจองคิวกับคลับฮวงจุ้ยแห่งประเทศไทย",
  title: "จองคิวปรึกษา อ.ดำรงชัย",
  stepOf: (step: number, total: number) => `ขั้นตอนที่ ${step} จาก ${total}`,
  steps: ["เลือกบริการ", "เลือกวันและเวลา", "ข้อมูลติดต่อ", "ชำระเงิน"],
  // Shown while the site is not yet connected to the club's Google Calendar.
  demoNotice: "โหมดทดลอง: ข้อมูลแพ็กเกจ ราคา และช่องเวลาเป็นตัวอย่าง ระบบยังไม่บันทึกคิวจริง",
  packages: {
    duration: (minutes: number) =>
      minutes % 60 === 0 ? `${minutes / 60} ชั่วโมง` : `${Math.floor(minutes / 60)} ชั่วโมง ${minutes % 60} นาที`,
    price: "ค่าบริการ",
    payNow: "ชำระตอนจอง",
    deposit: "มัดจำ",
    full: "ชำระเต็มจำนวน",
    onsite: "ลงพื้นที่",
  },
  calendar: {
    legend: "เลือกวันที่",
    previous: "เดือนก่อนหน้า",
    next: "เดือนถัดไป",
    loading: "กำลังโหลดช่องเวลาที่ว่าง…",
    error: "โหลดช่องเวลาไม่สำเร็จ ลองใหม่อีกครั้ง",
    retry: "ลองใหม่",
    noDate: "เลือกวันที่ในปฏิทินเพื่อดูเวลาที่ว่าง",
    slotsLegend: (date: string) => `เวลาที่ว่าง ${date}`,
    full: "วันนี้คิวเต็มแล้ว",
    taken: "ไม่ว่าง",
  },
  form: {
    name: "ชื่อ-นามสกุล",
    phone: "เบอร์โทรศัพท์",
    phoneHint: "เช่น 081 234 5678",
    lineId: "LINE ID",
    lineIdHint: "ไว้ส่งใบยืนยันคิว",
    email: "อีเมล (ไม่บังคับ)",
    address: "ที่ตั้งสถานที่ที่จะให้อาจารย์ไปดู",
    note: "สิ่งที่อยากปรึกษา (ไม่บังคับ)",
    consent: "ฉันได้อ่านและยอมรับ",
    consentLink: "ข้อกำหนดและเงื่อนไข",
    errors: {
      name: "กรุณากรอกชื่อ-นามสกุล",
      phone: "กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก",
      lineId: "กรุณากรอก LINE ID",
      email: "รูปแบบอีเมลไม่ถูกต้อง",
      address: "กรุณากรอกที่ตั้งสถานที่",
      consent: "กรุณายอมรับข้อกำหนดก่อนจองคิว",
    },
  },
  summary: {
    title: "สรุปการจอง",
    service: "บริการ",
    when: "วันเวลา",
    pay: "ยอดที่ต้องชำระ",
  },
  actions: {
    back: "ย้อนกลับ",
    next: "ถัดไป",
    submit: "ยืนยันการจอง",
    submitting: "กำลังจองคิว…",
    change: "เปลี่ยน",
  },
  errors: {
    slotTaken: "ช่องเวลานี้เพิ่งมีคนจองไป กรุณาเลือกเวลาใหม่",
    generic: "จองคิวไม่สำเร็จ กรุณาลองใหม่ หรือติดต่อเราทาง LINE",
  },
  payment: {
    title: "ชำระเงินเพื่อยืนยันคิว",
    held: (hours: number) => `เราล็อกคิวนี้ไว้ให้แล้ว กรุณาชำระภายใน ${hours} ชั่วโมง`,
    reference: "รหัสการจอง",
    amount: "ยอดโอน",
    amountHint: "โอนยอดนี้ให้ตรงทุกสตางค์ เพื่อให้เราจับคู่การโอนกับคิวของคุณได้ทันที",
    copy: "คัดลอกยอด",
    copied: "คัดลอกแล้ว",
    sendSlip: "ส่งสลิปทาง LINE",
    sendSlipNote: "เมื่อเราตรวจยอดแล้ว จะส่งข้อความยืนยันคิวกลับไปทาง LINE",
    slipMessage: (reference: string) => `แจ้งชำระเงิน รหัสการจอง ${reference}`,
  },
} as const;

// The club's LINE official account id, for a chat that opens with the booking's
// reference already typed (LINE's oaMessage link).
const lineAccountId = new URL(lineBooking).pathname.split("/").pop() ?? "";
export function lineSlipLink(reference: string): string {
  return `https://line.me/R/oaMessage/${lineAccountId}/?${encodeURIComponent(booking.payment.slipMessage(reference))}`;
}
