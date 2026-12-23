import { connection } from "next/server";
import { BookingFlow } from "@/components/sections/BookingFlow";
import { HomeHeader } from "@/components/sections/HomeHeader";
import { ServiceOverlay } from "@/components/sections/ServiceOverlay";
import { CheckoutBackdrop } from "@/components/ui/CheckoutBackdrop";
import { booking, bookingPath } from "@/content/booking";
import { shareImage } from "@/content/seo";
import { serviceDetails } from "@/content/services";
import { pageMetadata } from "@/lib/metadata";
import { isDemoMode } from "@/lib/booking/store";

// Kept out of search results until the real packages and the club's calendar are in.
export const metadata = {
  ...pageMetadata({ title: booking.seoTitle, description: booking.seoDescription, path: bookingPath, image: shareImage.home }),
  robots: { index: false, follow: true },
};

// The booking page (not in the Figma file yet: derived from the terms and payment flow,
// 91:1749 / 95:1788, with the same lacquer ground, navbar and parchment card). The
// steps run in the browser; the page itself is rendered per request only to know
// whether the club's calendar is connected.
export default async function BookingPage() {
  await connection();
  return (
    <div className="checkout-page relative isolate min-h-svh bg-lacquer font-thai text-parchment">
      <CheckoutBackdrop />
      <HomeHeader homeHref="/" />
      <main id="main" className="mx-auto flex w-full max-w-240 flex-col gap-4 px-4 pt-24 pb-6 md:gap-6 md:px-10 md:pb-24 lg:pt-34">
        <h1 className="text-h2 leading-tight font-semibold text-parchment">{booking.title}</h1>
        <BookingFlow demo={isDemoMode()} />
      </main>
      {serviceDetails.map((service) => (
        <ServiceOverlay key={service.slug} service={service} />
      ))}
    </div>
  );
}
