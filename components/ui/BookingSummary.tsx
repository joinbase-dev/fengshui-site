import { booking, type BookingPackage } from "@/content/booking";
import { formatBaht, formatLongDate, formatTime } from "@/lib/booking/format";
import { thaiDateKey } from "@/lib/booking/schedule";

// What has been chosen so far, above the contact form and the payment (where the exact
// amount has its own box, so it is left out here).
export function BookingSummary({ pkg, start, showPay = true }: { pkg: BookingPackage; start: string; showPay?: boolean }) {
  const copy = booking.summary;
  const rows = [
    [copy.service, pkg.name],
    [copy.when, `${formatLongDate(thaiDateKey(new Date(start)))} · ${formatTime(start)}`],
    ...(showPay ? [[copy.pay, formatBaht(pkg.payNow)]] : []),
  ];
  return (
    <section aria-label={copy.title} className="rounded-card border border-brass/50 bg-parchment-deep/70 px-4 py-3.5 md:px-5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-body">
        {rows.map(([term, detail]) => (
          <div key={term} className="contents">
            <dt className="text-umber-soft">{term}</dt>
            <dd className="font-semibold text-umber">{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
