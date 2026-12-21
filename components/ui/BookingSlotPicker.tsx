import { booking } from "@/content/booking";
import { formatLongDate, formatTime } from "@/lib/booking/format";
import type { Slot } from "@/lib/booking/schedule";

// Step 2, right: the chosen day's start times. Taken ones stay in place, struck through,
// so the day's rhythm is clear.
export function BookingSlotPicker({ date, slots, value, onChange }: { date?: string; slots: readonly Slot[]; value?: string; onChange: (start: string) => void }) {
  const copy = booking.calendar;
  if (!date) return <p className="text-body text-umber-soft">{copy.noDate}</p>;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="pb-3 text-body-lg font-semibold text-lacquer">{copy.slotsLegend(formatLongDate(date))}</legend>
      {slots.every((slot) => !slot.available) && <p className="text-body text-umber-soft">{copy.full}</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
        {slots.map((slot) => (
          <label
            key={slot.start}
            className={`relative flex min-h-11 items-center justify-center rounded-button border text-body font-semibold transition-colors duration-200 ease-refined has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cinnabar ${
              slot.available
                ? "cursor-pointer border-brass/70 bg-white/60 text-umber hover:border-cinnabar hover:bg-white has-checked:border-cinnabar has-checked:bg-cinnabar has-checked:text-parchment"
                : "cursor-not-allowed border-umber-soft/20 text-umber-soft/60 line-through"
            }`}
          >
            <input
              type="radio"
              name="slot"
              value={slot.start}
              disabled={!slot.available}
              checked={value === slot.start}
              onChange={() => onChange(slot.start)}
              className="sr-only"
            />
            {formatTime(slot.start)}
            {!slot.available && <span className="sr-only"> ({copy.taken})</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
