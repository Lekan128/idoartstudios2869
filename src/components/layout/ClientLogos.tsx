import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import clientsData from "../../data/clients.json";
import type { ClientLogo, ClientsData } from "../../types";

const clients = clientsData as ClientsData;

/*
 * Every logo gets roughly the same visual area, whatever its shape. Sized to one
 * height, a long wordmark dwarfs a square mark; fitted into one shared box, square
 * marks get about half the space of wordmarks. For a logo of width ÷ height = r:
 *
 *   height = SQUARE_HEIGHT × r^−EXPONENT, width = height × r
 *
 * Pure equal area would be an exponent of 0.5. 0.4 leaves wordmarks a little wider,
 * because their lettering needs the room to stay readable. A square logo is 60px
 * tall and a 4:1 wordmark about 138 × 35, both capped so nothing towers or sprawls.
 * Sizes are for sm and up; phones get 80% of them via --logo-k.
 */
const SQUARE_HEIGHT = 60;
const EXPONENT = 0.4;
const MAX_HEIGHT = 64;
const MAX_WIDTH = 160;

function logoSize(ratio: number, scale: number | undefined) {
  // The CMS "Size Adjustment": an optical nudge for a logo that looks heavier or
  // lighter than its area suggests. Kept within the range the CMS offers.
  const nudge = Math.min(1.3, Math.max(0.7, scale || 1));
  const height = SQUARE_HEIGHT * ratio ** -EXPONENT * nudge;
  const width = height * ratio;
  const fit = Math.min(1, MAX_HEIGHT / height, MAX_WIDTH / width);
  return { width: width * fit, height: height * fit };
}

const px = (n: number) => `calc(${n.toFixed(1)}px * var(--logo-k))`;

function Logo({ name, logo, url, scale }: ClientLogo) {
  // The shape is only known once the image has loaded. Until then (and at build
  // time) the logo sits in a fixed box, as it always did; the row's height is
  // fixed, so the switch never moves anything below it.
  const [ratio, setRatio] = useState<number | null>(null);
  const measure = useCallback((img: HTMLImageElement | null) => {
    // An SVG uploaded with only a viewBox can report no size: it keeps the box.
    if (img?.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setRatio(img.naturalWidth / img.naturalHeight);
    }
  }, []);

  const size = ratio ? logoSize(ratio, scale) : null;
  const style: CSSProperties | undefined = size ? { width: px(size.width), height: px(size.height) } : undefined;

  const img = (
    <img
      ref={measure}
      // A prerendered page may finish loading the image before the app takes over;
      // the ref covers that case, onLoad the rest.
      onLoad={(e) => measure(e.currentTarget)}
      src={logo}
      alt={name}
      title={name}
      // Not lazy: the marquee scrolls logos into view continuously, so deferred
      // ones pop in blank mid-animation. Low priority keeps them out of the way
      // of above-the-fold images instead.
      fetchPriority="low"
      style={style}
      // In each brand's own colours: recognisable at a glance, and logos like
      // MTN's yellow circle wash out in grey. Equal-area sizing keeps the mix
      // balanced. object-contain keeps the fallback box from distorting.
      className={`object-contain ${
        size ? "" : "h-10 w-[120px] sm:h-12 sm:w-[150px]"
      }`}
    />
  );

  if (url) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center">
        {img}
      </a>
    );
  }
  return <span className="flex shrink-0 items-center">{img}</span>;
}

interface Props {
  /** Every logo in view and standing still, for pages where something else already moves. */
  still?: boolean;
}

export default function ClientLogos({ still = false }: Props) {
  const items = clients.items ?? [];
  if (items.length === 0) return null;

  return (
    <section aria-label={clients.title} className="bg-white pb-1 pt-7 [--logo-k:0.8] sm:[--logo-k:1]">
      <h2 className="text-center text-xs font-bold tracking-widest text-neutral-500 uppercase">
        {clients.title}
      </h2>

      {still ? (
        <ul className="mx-auto mt-4 flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 sm:gap-x-12 sm:gap-y-5">
          {items.map((client) => (
            <li key={client.name} className="flex h-[52px] items-center sm:h-16">
              <Logo {...client} />
            </li>
          ))}
        </ul>
      ) : (
      <>
      {/* The track is duplicated so the -50% translate loops seamlessly; the copy
          is hidden from assistive tech and the marquee stops for reduced-motion
          users, who get a normal horizontal scroll instead. */}
      <div className="marquee mt-4">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              // Fixed at the tallest a logo can be, so sizing them never shifts the page.
              className="flex h-[52px] shrink-0 items-center gap-10 pr-10 sm:h-16 sm:gap-14 sm:pr-14"
              aria-hidden={copy === 1}
            >
              {items.map((client, i) => (
                <Logo key={`${copy}-${i}`} {...client} />
              ))}
            </div>
          ))}
        </div>
      </div>
      </>
      )}
    </section>
  );
}
