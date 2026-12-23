"use client";

import Image from "next/image";
import { useState } from "react";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { SaveQrButton } from "@/components/ui/SaveQrButton";
import { booking, bookingRules, lineSlipLink } from "@/content/booking";
import { payment } from "@/content/terms";
import { formatBaht } from "@/lib/booking/format";
import qrCode from "@/public/images/terms/promptpay-qr.png";

// Step 4: the slot is held. The reference, the exact amount (with its satang, to match
// the transfer), the club's QR from the payment page, and LINE to send the slip.
export function BookingPayment({ reference, amount }: { reference: string; amount: number }) {
  const copy = booking.payment;
  const [copied, setCopied] = useState(false);

  async function copyAmount() {
    try {
      await navigator.clipboard.writeText(amount.toFixed(2));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-5 text-center md:gap-6">
      <p className="text-body text-umber" role="status">
        {copy.held(bookingRules.holdHours)}
      </p>

      <dl className="grid w-full grid-cols-2 gap-3 md:max-w-120">
        <div className="flex flex-col gap-1 rounded-card border border-brass/50 bg-white/70 px-3 py-3">
          <dt className="text-kicker text-umber-soft">{copy.reference}</dt>
          <dd className="text-h3 font-semibold tracking-wide text-lacquer">{reference}</dd>
        </div>
        <div className="flex flex-col gap-1 rounded-card border border-cinnabar/60 bg-white/70 px-3 py-3">
          <dt className="text-kicker text-umber-soft">{copy.amount}</dt>
          <dd className="text-h3 font-semibold text-cinnabar">{formatBaht(amount, true)}</dd>
        </div>
      </dl>
      <p className="-mt-2 max-w-120 text-kicker text-umber-soft">{copy.amountHint}</p>

      <figure className="relative flex flex-col items-center gap-3.5 rounded-card border border-brass/80 bg-white p-4.5 md:p-5.5">
        <CornerMarks variant="qr" />
        <Image src={qrCode} alt={payment.qrAlt} sizes="(min-width: 768px) 260px, 220px" className="size-55 md:size-65" />
        <figcaption className="text-xs leading-5 md:text-kicker">{payment.accountName}</figcaption>
      </figure>

      <div className="flex w-full flex-col items-center gap-3">
        <button
          type="button"
          onClick={copyAmount}
          className="flex h-11 w-full cursor-pointer items-center justify-center rounded-button border-[1.2px] border-cinnabar px-6 text-action font-semibold text-cinnabar transition duration-200 ease-refined hover:bg-cinnabar hover:text-parchment active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cinnabar md:w-79.5"
        >
          <span aria-live="polite">{copied ? copy.copied : copy.copy}</span>
        </button>
        <SaveQrButton src={qrCode.src} />
        <a
          href={lineSlipLink(reference)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 w-full items-center justify-center rounded-button bg-linear-to-r from-brass-light to-brass px-6 text-action font-semibold text-lacquer-deep transition duration-200 ease-refined hover:brightness-105 hover:shadow-md active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cinnabar md:h-13 md:w-79.5"
        >
          {copy.sendSlip}
          <span className="sr-only"> (เปิด LINE ของคลับ)</span>
        </a>
        <p className="max-w-100 text-kicker text-umber-soft">{copy.sendSlipNote}</p>
      </div>
    </div>
  );
}
