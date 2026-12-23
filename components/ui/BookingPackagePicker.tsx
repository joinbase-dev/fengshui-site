import { booking, bookingPackages, type BookingPackage } from "@/content/booking";
import { formatBaht } from "@/lib/booking/format";

// Step 1: the packages as radio cards, with their length, price and what is paid now.
export function BookingPackagePicker({ value, onChange }: { value?: string; onChange: (pkg: BookingPackage) => void }) {
  const copy = booking.packages;
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">{booking.steps[0]}</legend>
      {bookingPackages.map((pkg) => (
        <label
          key={pkg.id}
          className="group relative flex cursor-pointer flex-col gap-2 rounded-card border border-brass/60 bg-white/60 p-4 transition-colors duration-200 ease-refined hover:border-brass hover:bg-white has-checked:border-cinnabar has-checked:bg-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cinnabar md:flex-row md:items-center md:gap-6 md:px-6"
        >
          <input
            type="radio"
            name="package"
            value={pkg.id}
            checked={value === pkg.id}
            onChange={() => onChange(pkg)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="absolute top-4 right-4 size-5 rounded-full border-[1.5px] border-brass transition-colors duration-200 ease-refined peer-checked:border-[6px] peer-checked:border-cinnabar md:static md:shrink-0"
          />
          <span className="flex flex-1 flex-col gap-1 pr-8 md:pr-0">
            <span className="flex flex-wrap items-center gap-2 text-h3 leading-snug font-semibold text-lacquer">
              {pkg.name}
              {pkg.onsite && (
                <span className="rounded-full bg-parchment-deep px-2.5 py-0.5 text-kicker font-medium text-cinnabar">{copy.onsite}</span>
              )}
            </span>
            <span className="text-body text-umber-soft">
              {pkg.summary} · {copy.duration(pkg.durationMinutes)}
            </span>
          </span>
          <span className="flex flex-col md:items-end md:text-right">
            <span className="text-body-lg font-semibold text-umber">{formatBaht(pkg.price)}</span>
            <span className="text-kicker text-umber-soft">
              {pkg.payNow < pkg.price ? `${copy.deposit} ${formatBaht(pkg.payNow)}` : copy.full}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
