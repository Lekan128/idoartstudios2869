import { Link } from "react-router-dom";
import homeData from "../../data/home.json";
import type { DrawingPair, HomeData } from "../../types";
import SectionHeading from "./SectionHeading";

const home = homeData as HomeData;

/** Opens the booking form with the kind of event already chosen. */
const bookingLink = (formType: string) => `/spot-on-caricature/?type=${encodeURIComponent(formType)}#event-booking`;

// The picture's layout, in % of its width: a 3:4 photo, and a 3:4 drawing that
// overlaps one bottom corner and hangs a little below it.
const PHOTO_W = 72;
const PHOTO_H = 96;
const DRAWING_W = 38;
const HEIGHT = 104;
const DRAWING_TOP = HEIGHT - (DRAWING_W * 4) / 3;

/** The guest's photo and the drawing, with an arrow from one to the same art in the other. */
function PairPicture({ pair }: { pair: DrawingPair }) {
  const left = pair.drawingSide === "left";
  const tip = { x: (left ? 100 - PHOTO_W : 0) + (pair.pointX / 100) * PHOTO_W, y: (pair.pointY / 100) * PHOTO_H };
  // Leave from the drawing's top when pointing up, otherwise from its inner side.
  const up = tip.y < DRAWING_TOP;
  const from = up
    ? { x: left ? DRAWING_W * 0.4 : 100 - DRAWING_W * 0.4, y: DRAWING_TOP - 1 }
    : { x: left ? DRAWING_W + 1 : 99 - DRAWING_W, y: tip.y + 3 };
  const bend = up ? { x: from.x, y: tip.y } : { x: (from.x + tip.x) / 2, y: tip.y - 7 };
  const angle = (Math.atan2(tip.y - bend.y, tip.x - bend.x) * 180) / Math.PI;
  const line = `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${tip.x} ${tip.y}`;
  const head = <path d="M-4.2 -3.2L0 0L-4.2 3.2" transform={`translate(${tip.x} ${tip.y}) rotate(${angle})`} />;

  return (
    <div className="relative mx-auto max-w-md" style={{ aspectRatio: `100 / ${HEIGHT}` }}>
      <img
        src={pair.photo}
        alt={pair.photoAlt}
        loading="lazy"
        className={`absolute top-0 aspect-[3/4] rounded-2xl object-cover shadow-lg ${left ? "right-0" : "left-0"}`}
        style={{ width: `${PHOTO_W}%` }}
      />
      <img
        src={pair.drawing}
        alt={pair.drawingAlt}
        loading="lazy"
        className={`absolute bottom-0 aspect-[3/4] rounded-xl bg-white object-contain p-1.5 shadow-xl ring-1 ring-black/10 ${left ? "left-0" : "right-0"}`}
        style={{ width: `${DRAWING_W}%` }}
      />
      <svg viewBox={`0 0 100 ${HEIGHT}`} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* White underneath, so the arrow reads on any photo. */}
        <g stroke="#fff" strokeWidth="3.4">
          <path d={line} />
          {head}
        </g>
        <g className="stroke-pink-600" strokeWidth="1.6">
          <path d={line} />
          {head}
        </g>
      </svg>
    </div>
  );
}

/**
 * The proof, then who it's for: each guest at the event with the drawing they're
 * holding overlapping a corner, and the kinds of event in words underneath.
 */
export default function EventTypes() {
  return (
    <section id="events" className="scroll-mt-20 bg-white pb-16 pt-14 sm:pb-20 sm:pt-16">
      <SectionHeading eyebrow={home.eventTypesEyebrow} title={home.eventTypesTitle} />

      {home.pairs?.length > 0 && (
        <div className="mx-auto mt-10 grid max-w-5xl gap-12 px-4 sm:px-6 md:grid-cols-2 md:gap-16">
          {home.pairs.map((pair) => (
            <figure key={pair.photo}>
              <PairPicture pair={pair} />
              <figcaption className="mt-5 text-center">
                <span className="font-display text-lg font-semibold text-neutral-900">{pair.title}</span>
                <span className="block text-sm text-neutral-600">{pair.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {home.eventTypes?.length > 0 && (
        <div className="mx-auto mt-14 max-w-6xl px-4 sm:mt-16 sm:px-6">
          <h3 className="text-center text-2xl font-extrabold text-neutral-900 sm:text-3xl">{home.eventTypesQuestion}</h3>
          <div className="mt-6 grid gap-3 md:grid-cols-3 md:gap-5">
            {home.eventTypes.map((type) => (
              <Link
                key={type.title}
                to={bookingLink(type.formType)}
                className="group flex flex-col rounded-2xl bg-pink-50 p-5 transition-colors hover:bg-pink-100 sm:p-6"
              >
                <h4 className="font-display text-xl font-bold text-neutral-900">{type.title}</h4>
                <p className="mt-1 text-neutral-700">{type.body}</p>
                <span className="mt-auto pt-4 text-sm font-bold text-pink-700">
                  {type.linkLabel}{" "}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            ))}
          </div>
          {home.eventTypesMore && home.eventTypesMore.length > 0 && (
            <ul className="mt-5 flex flex-wrap justify-center gap-2">
              {home.eventTypesMore.map((type) => (
                <li key={type.label}>
                  <Link
                    to={bookingLink(type.formType)}
                    className="inline-flex min-h-11 items-center rounded-full border border-pink-200 px-4 text-sm font-semibold text-neutral-800 transition-colors hover:border-pink-400 hover:text-pink-700"
                  >
                    {type.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
