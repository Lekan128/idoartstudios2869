import { Link } from "react-router-dom";
import homeData from "../../data/home.json";
import bookingData from "../../data/event-booking.json";
import siteData from "../../data/site.json";
import type { EventBookingData, HomeData, SiteData } from "../../types";
import { track } from "../../lib/analytics";
import { cardRates, formatRate, shortPlanName } from "../../lib/event";
import BookEventLink from "../layout/BookEventLink";
import SectionHeading from "./SectionHeading";

const home = homeData as HomeData;
const booking = bookingData as EventBookingData;
const site = siteData as SiteData;

/** How many inclusions each card lists; the booking form lists them all. */
const PREVIEW = 3;

/**
 * Every event package with its prices, on the homepage: price is what buyers look
 * for first. Each card opens the booking form with that package chosen. Read from the same data as the event page, so the two always agree.
 */
export default function PackagePrices() {
  return (
    <section id="prices" className="scroll-mt-20 bg-pink-50/60 py-16 sm:py-20">
      <SectionHeading eyebrow={home.pricesEyebrow} title={home.pricesTitle} />
      <ul className="mx-auto mt-12 grid max-w-6xl gap-x-4 gap-y-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {booking.plans.map((plan) => (
          <li
            key={plan.id}
            className={`group relative flex flex-col rounded-2xl bg-white p-5 shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-pink-500 hover:shadow-md ${
              plan.badge ? "ring-2 ring-pink-400" : "ring-1 ring-pink-100 hover:ring-pink-300"
            }`}
          >
            {plan.badge && (
              <span className="absolute -top-3 left-5 rounded-full bg-pink-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                {plan.badge}
              </span>
            )}
            <h3 className="text-lg font-bold leading-tight text-neutral-900">
              {/* Stretched over the whole card, so a tap anywhere on it counts. */}
              <Link
                to={`/spot-on-caricature/?plan=${plan.id}#event-booking`}
                onClick={() => track("home_package_clicked", { plan: plan.id })}
                className="outline-none after:absolute after:inset-0 after:rounded-2xl"
              >
                {plan.name}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-neutral-600">{plan.tagline}</p>
            <div className="mb-4 mt-3 text-sm text-neutral-700">
              {plan.includesIntro && <p className="mb-1.5 font-semibold text-neutral-800">{plan.includesIntro}</p>}
              <ul className="space-y-1.5">
                {plan.features.slice(0, PREVIEW).map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden="true" className="font-bold text-pink-600">
                      ✓
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <dl className="mt-auto divide-y divide-pink-100 border-t border-pink-100 text-sm">
              {cardRates(plan).map((rate) => (
                <div key={rate.label} className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-neutral-600">
                    {rate.label}
                    {rate.note && <span className="block text-xs text-neutral-500">{rate.note}</span>}
                  </dt>
                  <dd className="whitespace-nowrap font-extrabold text-neutral-900">{formatRate(booking, rate.price)}</dd>
                </div>
              ))}
            </dl>
            <p aria-hidden="true" className="mt-3 text-sm font-bold text-pink-700 underline-offset-4 group-hover:underline">
              Book {shortPlanName(plan)} →
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-col items-center gap-4 px-4 text-center">
        <BookEventLink
          placement="home_prices"
          className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-7 py-3 text-base font-semibold text-white shadow-md transition-colors hover:bg-pink-700"
        >
          {site.bookEventLabel}
          <span aria-hidden="true">→</span>
        </BookEventLink>
        <Link
          to="/spot-on-caricature/#faq"
          className="text-sm font-semibold text-neutral-700 underline decoration-pink-300 underline-offset-4 hover:text-pink-700"
        >
          Questions about space, timing or prints?
        </Link>
      </div>
    </section>
  );
}
