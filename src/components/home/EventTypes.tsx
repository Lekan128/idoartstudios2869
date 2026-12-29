import homeData from "../../data/home.json";
import type { HomeData } from "../../types";
import SectionHeading from "./SectionHeading";

const home = homeData as HomeData;

/**
 * The proof, then who it's for: each drawing beside the guest holding that very
 * drawing, joined as one tagged pair, with the kinds of event in words underneath.
 */
export default function EventTypes() {
  return (
    <section id="events" className="scroll-mt-20 bg-white pb-16 pt-14 sm:pb-20 sm:pt-16">
      <SectionHeading eyebrow={home.eventTypesEyebrow} title={home.eventTypesTitle} />

      {home.pairs?.length > 0 && (
        <div className="mx-auto mt-10 grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-8">
          {home.pairs.map((pair) => (
            <figure key={pair.photo}>
              <div className="relative grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-pink-200">
                <img src={pair.drawing} alt={pair.drawingAlt} loading="lazy" className="aspect-[3/4] w-full bg-white object-contain p-1.5" />
                <img src={pair.photo} alt={pair.photoAlt} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                {/* The join: this drawing became that keepsake. */}
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-pink-600 text-white shadow-lg ring-4 ring-white sm:h-12 sm:w-12"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </div>
              <figcaption className="mt-3 text-center">
                <span className="font-display text-lg font-semibold text-neutral-900">{pair.title}</span>
                <span className="block text-sm text-neutral-600">{pair.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {home.eventTypes?.length > 0 && (
        <div className="mx-auto mt-14 grid max-w-6xl gap-6 px-4 text-center sm:px-6 md:grid-cols-3 md:gap-8">
          {home.eventTypes.map((type) => (
            <div key={type.title}>
              <h3 className="text-xl font-bold text-neutral-900">{type.title}</h3>
              <p className="mt-1 text-balance text-neutral-700">{type.body}</p>
            </div>
          ))}
        </div>
      )}
      {home.eventTypesMore && <p className="mx-auto mt-8 max-w-2xl text-balance px-4 text-center text-sm text-neutral-600">{home.eventTypesMore}</p>}
    </section>
  );
}
