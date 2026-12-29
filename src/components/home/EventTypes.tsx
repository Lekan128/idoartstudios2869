import homeData from "../../data/home.json";
import type { HomeData } from "../../types";
import SectionHeading from "./SectionHeading";

const home = homeData as HomeData;

/** Who books us, each with a real example, so every visitor sees their own kind of event. */
export default function EventTypes() {
  if (!home.eventTypes?.length) return null;

  return (
    <section id="events" className="scroll-mt-20 bg-white pb-16 pt-12 sm:pb-20 sm:pt-16">
      <SectionHeading eyebrow={home.eventTypesEyebrow} title={home.eventTypesTitle} />
      <div className="mx-auto mt-10 grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3 md:gap-6">
        {home.eventTypes.map((type) => (
          // Picture beside the text on phones, so the prices below stay a short scroll away.
          <article key={type.title} className="flex items-center gap-4 md:block">
            <div className="aspect-[4/5] w-2/5 shrink-0 md:w-auto overflow-hidden rounded-2xl bg-white ring-1 ring-pink-100">
              <img
                src={type.image}
                alt={type.alt}
                loading="lazy"
                className={`h-full w-full ${type.wholeImage ? "object-contain p-2 md:p-4" : "object-cover"}`}
              />
            </div>
            <div className="md:mt-4">
              <h3 className="text-xl font-bold text-neutral-900">{type.title}</h3>
              <p className="mt-1.5 text-[15px] text-neutral-700 md:text-base">{type.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
