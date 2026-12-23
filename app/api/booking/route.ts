import { bookingPackages } from "@/content/booking";
import { isBookableSlot, slotsForDate, thaiDateKey } from "@/lib/booking/schedule";
import { busyTimes, holdBooking } from "@/lib/booking/store";
import { parseBookingForm } from "@/lib/booking/validation";

// POST /api/booking: checks the slot is still free, then holds it in the calendar and
// returns the booking's reference and the exact amount to transfer.
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = parseBookingForm(body);
  // The form's hidden "website" field is left empty by people and filled by bots.
  if (!parsed.ok) return Response.json({ error: "invalid", fields: parsed.fields }, { status: 400 });
  if (parsed.spam) return Response.json({ error: "invalid", fields: [] }, { status: 400 });

  const { values } = parsed;
  const pkg = bookingPackages.find((item) => item.id === values.packageId);
  const start = new Date(values.start);
  if (!pkg || Number.isNaN(start.getTime())) return Response.json({ error: "invalid", fields: ["start"] }, { status: 400 });
  if (pkg.onsite && !values.address) return Response.json({ error: "invalid", fields: ["address"] }, { status: 400 });

  try {
    const day = thaiDateKey(start);
    const dayStart = new Date(`${day}T00:00:00+07:00`);
    const busy = await busyTimes({ start: new Date(dayStart.getTime() - 24 * 60 * 60_000), end: new Date(dayStart.getTime() + 48 * 60 * 60_000) });
    const now = new Date();
    if (!isBookableSlot(pkg, start, busy, now)) {
      const offered = slotsForDate(pkg, day, busy, now).some((slot) => slot.start === start.toISOString());
      return Response.json({ error: offered ? "slot-taken" : "invalid" }, { status: offered ? 409 : 400 });
    }
    const hold = await holdBooking({ ...values, pkg, start, address: pkg.onsite ? values.address : "" });
    return Response.json(hold, { status: 201 });
  } catch (error) {
    console.error("Booking failed", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
