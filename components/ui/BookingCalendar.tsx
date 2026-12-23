import { booking } from "@/content/booking";
import { formatLongDate, formatMonth } from "@/lib/booking/format";
import { monthDates } from "@/lib/booking/schedule";

const weekdays = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

type Props = {
  month: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onMonthChange: (step: -1 | 1) => void;
  // Days with at least one free slot; every other day is shown but cannot be picked.
  openDays: ReadonlySet<string>;
  selected?: string;
  onSelect: (date: string) => void;
  busy: boolean;
};

// Step 2, left: one month, Sunday first as Thai calendars print it. Days with a free slot
// are buttons; the rest are greyed out.
export function BookingCalendar({ month, canGoBack, canGoForward, onMonthChange, openDays, selected, onSelect, busy }: Props) {
  const dates = monthDates(month);
  const leading = new Date(`${dates[0]}T00:00:00Z`).getUTCDay();
  const copy = booking.calendar;
  const navButton =
    "flex size-11 cursor-pointer items-center justify-center rounded-full text-lacquer transition-colors duration-200 ease-refined hover:bg-parchment-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-col gap-3" aria-busy={busy}>
      <div className="flex items-center justify-between">
        <button type="button" className={navButton} disabled={!canGoBack} onClick={() => onMonthChange(-1)} aria-label={copy.previous}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
            <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h3 className="text-body-lg font-semibold text-lacquer" aria-live="polite">
          {formatMonth(month)}
        </h3>
        <button type="button" className={navButton} disabled={!canGoForward} onClick={() => onMonthChange(1)} aria-label={copy.next}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
            <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div role="group" aria-label={copy.legend} className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((day) => (
          <span key={day} aria-hidden="true" className="pb-1 text-kicker text-umber-soft">
            {day}
          </span>
        ))}
        {Array.from({ length: leading }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}
        {dates.map((date) => {
          const open = openDays.has(date);
          const isSelected = date === selected;
          return (
            <button
              key={date}
              type="button"
              disabled={!open}
              aria-pressed={isSelected}
              aria-label={formatLongDate(date)}
              onClick={() => onSelect(date)}
              className={`mx-auto flex size-11 items-center justify-center rounded-full text-body transition-colors duration-200 ease-refined focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar ${
                isSelected
                  ? "cursor-pointer bg-cinnabar font-semibold text-parchment"
                  : open
                    ? "cursor-pointer font-semibold text-umber hover:bg-parchment-deep"
                    : "cursor-default text-umber-soft/45"
              }`}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
