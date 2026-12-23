import type { NextRequest } from "next/server";
import { bookingPackages } from "@/content/booking";
import { isMonthKey, monthDates, slotsForDate, thaiInstant, type Slot } from "@/lib/booking/schedule";
import { busyTimes, isDemoMode } from "@/lib/booking/store";

// GET /api/booking/availability?package=<id>&month=YYYY-MM: the package's slots on every
// day of a Thai calendar month, each free or taken, read live from the calendar.
export async function GET(request: NextRequest) {
  const pkg = bookingPackages.find((item) => item.id === request.nextUrl.searchParams.get("package"));
  const month = request.nextUrl.searchParams.get("month") ?? "";
  if (!pkg || !isMonthKey(month)) return Response.json({ error: "bad-request" }, { status: 400 });

  const dates = monthDates(month);
  const range = {
    start: thaiInstant(dates[0], "00:00"),
    end: new Date(thaiInstant(dates[dates.length - 1], "00:00").getTime() + 24 * 60 * 60_000),
  };

  try {
    const busy = await busyTimes(range);
    const now = new Date();
    const days: Record<string, Slot[]> = {};
    for (const date of dates) {
      const slots = slotsForDate(pkg, date, busy, now);
      if (slots.length > 0) days[date] = slots;
    }
    return Response.json({ demo: isDemoMode(), days }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Booking availability failed", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
