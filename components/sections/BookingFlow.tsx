"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookingCalendar } from "@/components/ui/BookingCalendar";
import { BookingField } from "@/components/ui/BookingField";
import { BookingPackagePicker } from "@/components/ui/BookingPackagePicker";
import { BookingPayment } from "@/components/ui/BookingPayment";
import { BookingSlotPicker } from "@/components/ui/BookingSlotPicker";
import { BookingSummary } from "@/components/ui/BookingSummary";
import { booking, bookingRules, type BookingPackage } from "@/content/booking";
import { termsPath } from "@/content/terms";
import { thaiDateKey, type Slot } from "@/lib/booking/schedule";
import { fieldErrors, type BookingField as Field } from "@/lib/booking/validation";

// Slots for one package and month ("physiognomy 2026-12"); anything else is still loading.
type Availability = { key: string; status: "error" } | { key: string; status: "ready"; days: Record<string, Slot[]> };
type Contact = { name: string; phone: string; lineId: string; email: string; address: string; note: string };

const emptyContact: Contact = { name: "", phone: "", lineId: "", email: "", address: "", note: "" };

function monthOf(date: Date): string {
  return thaiDateKey(date).slice(0, 7);
}

function shiftMonth(month: string, step: number): string {
  const [year, index] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, index - 1 + step, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

const primaryButton =
  "flex h-12 w-full cursor-pointer items-center justify-center rounded-button bg-linear-to-r from-brass-light to-brass px-6 text-action font-semibold text-lacquer-deep transition duration-200 ease-refined hover:brightness-105 hover:shadow-md active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cinnabar disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100 disabled:hover:shadow-none disabled:active:scale-100 md:w-auto md:min-w-48";
const backButton =
  "flex h-12 cursor-pointer items-center justify-center rounded-button px-4 text-action whitespace-nowrap font-semibold text-lacquer transition-colors duration-200 ease-refined hover:bg-parchment-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar";

// The booking page's four steps in one parchment card: package, day and time, contact
// details, then the QR. Slots come live from /api/booking/availability; the booking is
// held by /api/booking, which re-checks the slot first.
export function BookingFlow({ demo }: { demo: boolean }) {
  const [step, setStep] = useState(0);
  const [pkg, setPkg] = useState<BookingPackage>();
  const [firstMonth] = useState(() => monthOf(new Date(Date.now() + bookingRules.minNoticeHours * 3_600_000)));
  const [lastMonth] = useState(() => monthOf(new Date(Date.now() + bookingRules.maxDaysAhead * 86_400_000)));
  const [month, setMonth] = useState(firstMonth);
  const [loaded, setLoaded] = useState<Availability>();
  const [attempt, setAttempt] = useState(0);
  const [date, setDate] = useState<string>();
  const [start, setStart] = useState<string>();
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Field[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [hold, setHold] = useState<{ reference: string; amount: number }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const availabilityKey = pkg ? `${pkg.id} ${month} ${attempt}` : "";
  const availability = loaded?.key === availabilityKey ? loaded : { status: "loading" as const };

  useEffect(() => {
    if (step !== 1 || !pkg) return;
    const controller = new AbortController();
    fetch(`/api/booking/availability?package=${pkg.id}&month=${month}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { days: Record<string, Slot[]> };
        setLoaded({ key: availabilityKey, status: "ready", days: body.days });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key: availabilityKey, status: "error" });
      });
    return () => controller.abort();
  }, [step, pkg, month, availabilityKey]);

  // Each new step moves focus to the card's heading, so screen readers announce it and
  // keyboard users start from the top.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [step]);

  function goTo(next: number) {
    moved.current = true;
    setNotice(undefined);
    setStep(next);
  }

  const days = availability.status === "ready" ? availability.days : {};
  const openDays = new Set(Object.entries(days).filter(([, slots]) => slots.some((slot) => slot.available)).map(([key]) => key));
  const copy = booking;
  const formCopy = copy.form;
  const errorText = (field: Field) => (errors.includes(field) ? formCopy.errors[field] : undefined);

  function update(field: keyof Contact, value: string) {
    setContact((current) => ({ ...current, [field]: value }));
    if (errors.length > 0) setErrors((current) => current.filter((item) => item !== field));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pkg || !start) return;
    const found = fieldErrors(contact, { onsite: pkg.onsite });
    if (!consent) found.push("consent");
    setErrors(found);
    if (found.length > 0) {
      document.getElementById(`booking-${found[0]}`)?.focus();
      return;
    }
    setSubmitting(true);
    setNotice(undefined);
    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contact, packageId: pkg.id, start, consent, website }),
      });
      if (response.status === 409) {
        setStart(undefined);
        setAttempt((count) => count + 1);
        goTo(1);
        setNotice(copy.errors.slotTaken);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { reference: string; amount: number };
      setHold(body);
      goTo(3);
    } catch {
      setNotice(copy.errors.generic);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="booking-step"
      className="flex w-full flex-col gap-5 rounded-card border border-brass/70 bg-parchment px-4 py-6 text-umber shadow-payment md:gap-6 md:rounded-document md:px-10 md:py-10"
    >
      <header className="flex flex-col gap-1">
        <p className="text-kicker font-medium text-cinnabar">{copy.stepOf(step + 1, copy.steps.length)}</p>
        <h2 id="booking-step" ref={heading} tabIndex={-1} className="text-h3 font-semibold text-lacquer outline-none">
          {step === 3 ? copy.payment.title : copy.steps[step]}
        </h2>
        <ol aria-hidden="true" className="mt-2 grid grid-cols-4 gap-1.5">
          {copy.steps.map((label, index) => (
            <li key={label} className={`h-1 rounded-full ${index <= step ? "bg-cinnabar" : "bg-brass/30"}`} />
          ))}
        </ol>
      </header>

      {demo && (
        <p className="rounded-button border border-dashed border-brass bg-parchment-deep/60 px-3.5 py-2.5 text-kicker text-umber">{copy.demoNotice}</p>
      )}

      {notice && (
        <p role="alert" className="rounded-button border border-cinnabar/50 bg-white px-3.5 py-2.5 text-body font-medium text-cinnabar">
          {notice}
        </p>
      )}

      {step === 0 && (
        <>
          <BookingPackagePicker
            value={pkg?.id}
            onChange={(next) => {
              if (next.id !== pkg?.id) {
                setDate(undefined);
                setStart(undefined);
              }
              setPkg(next);
            }}
          />
          <div className="flex justify-end">
            <button type="button" className={primaryButton} disabled={!pkg} onClick={() => goTo(1)}>
              {copy.actions.next}
            </button>
          </div>
        </>
      )}

      {step === 1 && pkg && (
        <>
          <div className="grid gap-6 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-10">
            <BookingCalendar
              month={month}
              canGoBack={month > firstMonth}
              canGoForward={month < lastMonth}
              onMonthChange={(delta) => setMonth((current) => shiftMonth(current, delta))}
              openDays={openDays}
              selected={date}
              busy={availability.status === "loading"}
              onSelect={(next) => {
                setDate(next);
                setStart(undefined);
              }}
            />
            <div className="flex flex-col gap-3 md:border-l md:border-brass/40 md:pl-10">
              {availability.status === "loading" && (
                <p role="status" className="text-body text-umber-soft">
                  {copy.calendar.loading}
                </p>
              )}
              {availability.status === "error" && (
                <div role="alert" className="flex flex-col items-start gap-2">
                  <p className="text-body text-cinnabar">{copy.calendar.error}</p>
                  <button type="button" className={backButton} onClick={() => setAttempt((count) => count + 1)}>
                    {copy.calendar.retry}
                  </button>
                </div>
              )}
              {availability.status === "ready" && (
                <BookingSlotPicker date={date && days[date] ? date : undefined} slots={date ? (days[date] ?? []) : []} value={start} onChange={setStart} />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <button type="button" className={backButton} onClick={() => goTo(0)}>
              {copy.actions.back}
            </button>
            <button type="button" className={primaryButton} disabled={!start} onClick={() => goTo(2)}>
              {copy.actions.next}
            </button>
          </div>
        </>
      )}

      {step === 2 && pkg && start && (
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <BookingSummary pkg={pkg} start={start} />
          <div className="grid gap-4 md:grid-cols-2">
            <BookingField id="booking-name" label={formCopy.name} autoComplete="name" required value={contact.name} onChange={(e) => update("name", e.target.value)} error={errorText("name")} className="md:col-span-2" />
            <BookingField id="booking-phone" label={formCopy.phone} hint={formCopy.phoneHint} type="tel" inputMode="tel" autoComplete="tel" required value={contact.phone} onChange={(e) => update("phone", e.target.value)} error={errorText("phone")} />
            <BookingField id="booking-lineId" label={formCopy.lineId} hint={formCopy.lineIdHint} autoComplete="off" autoCapitalize="none" required value={contact.lineId} onChange={(e) => update("lineId", e.target.value)} error={errorText("lineId")} />
            <BookingField id="booking-email" label={formCopy.email} type="email" autoComplete="email" value={contact.email} onChange={(e) => update("email", e.target.value)} error={errorText("email")} className="md:col-span-2" />
            {pkg.onsite && (
              <BookingField id="booking-address" label={formCopy.address} multiline autoComplete="street-address" required value={contact.address} onChange={(e) => update("address", e.target.value)} error={errorText("address")} className="md:col-span-2" />
            )}
            <BookingField id="booking-note" label={formCopy.note} multiline value={contact.note} onChange={(e) => update("note", e.target.value)} className="md:col-span-2" />
          </div>

          {/* Hidden from people; bots that fill every field give themselves away. */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="booking-website">Website</label>
            <input id="booking-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="group flex cursor-pointer items-start gap-3">
              <span className="relative flex size-6 shrink-0 items-center justify-center">
                <input
                  id="booking-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setErrors((current) => current.filter((item) => item !== "consent"));
                  }}
                  aria-invalid={errors.includes("consent")}
                  aria-describedby={errors.includes("consent") ? "booking-consent-error" : undefined}
                  className="peer absolute inset-0 cursor-pointer appearance-none rounded-check border-[1.5px] border-brass bg-white transition-colors duration-200 ease-refined checked:border-cinnabar checked:bg-cinnabar group-hover:border-cinnabar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar"
                />
                <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none relative size-4 text-parchment opacity-0 transition-opacity duration-200 ease-refined peer-checked:opacity-100">
                  <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="text-body text-umber">
                {formCopy.consent}{" "}
                <Link href={termsPath} target="_blank" className="rounded-sm font-semibold text-cinnabar underline underline-offset-4 transition-colors duration-200 ease-refined hover:text-lacquer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar">
                  {formCopy.consentLink}
                  <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                </Link>
              </span>
            </label>
            {errors.includes("consent") && (
              <p id="booking-consent-error" className="pl-9 text-kicker font-medium text-cinnabar">
                {formCopy.errors.consent}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <button type="button" className={backButton} onClick={() => goTo(1)}>
              {copy.actions.back}
            </button>
            <button type="submit" className={primaryButton} disabled={submitting} aria-disabled={submitting}>
              {submitting ? copy.actions.submitting : copy.actions.submit}
            </button>
          </div>
        </form>
      )}

      {step === 3 && pkg && start && hold && (
        <>
          <BookingSummary pkg={pkg} start={start} showPay={false} />
          <BookingPayment reference={hold.reference} amount={hold.amount} />
        </>
      )}
    </section>
  );
}
