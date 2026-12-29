import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import type { GalleryItem } from "../../types";
import { useReducedMotion } from "../../lib/hydration";
import SectionHeading from "./SectionHeading";

/** Where each print lies on the table (percent of the table) and how far it's tilted. */
const SPOTS = [
  { left: 1, top: 2, tilt: -5 },
  { left: 21, top: 0, tilt: 3 },
  { left: 41, top: 3, tilt: -2 },
  { left: 60, top: 0, tilt: 4 },
  { left: 80, top: 3, tilt: -4 },
  { left: 10, top: 49, tilt: 4 },
  { left: 31, top: 51, tilt: -3 },
  { left: 51, top: 49, tilt: 3 },
  { left: 71, top: 51, tilt: -5 },
];

/** How far a print in the phone pile must be pushed before it leaves the top. */
const FLICK_PX = 50;
/** Matches the .print transition in index.css. */
const FLY_MS = 280;
/** Lets the prints finish landing before the swipe hint plays. */
const HINT_DELAY_MS = 1600;

/** Phones show the prints as a pile; wider screens spread them on the table. */
const isPile = () => !window.matchMedia("(min-width: 768px)").matches;

interface Props {
  photos: GalleryItem[];
  eyebrow: string;
  title: string;
}

/**
 * Guest photos as real prints. From md up they're tossed onto a table once, as it
 * scrolls into view, and can be picked up and moved. On phones they're a pile: flick
 * or tap the top one to see the next, which a finger shows once, unless they have
 * already done it. Otherwise nothing moves unless the visitor moves it.
 */
export default function PhotoTable({ photos, eyebrow, title }: Props) {
  const prints = photos.slice(0, SPOTS.length);
  const count = prints.length;
  const tableRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  // "laid" is also what the prerendered page shows, so the photos never depend on scripts.
  const [entrance, setEntrance] = useState<"laid" | "waiting" | "tossed">("laid");
  // Bottom to top. Starts reversed so the first photo tops the phone pile.
  const [order, setOrder] = useState(() => prints.map((_, i) => i).reverse());
  const [offsets, setOffsets] = useState<Record<number, { x: number; y: number }>>({});
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef({ x: 0, y: 0, fromX: 0, fromY: 0 });
  const flying = useRef(false);
  const [hinting, setHinting] = useState(false);
  /** The pile has been touched, or the hint has played: never show it again. */
  const hintDone = useRef(false);

  useEffect(() => {
    const table = tableRef.current;
    if (!table || reducedMotion || typeof IntersectionObserver === "undefined") return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Already on screen when the page loads: leave the prints where they lie.
          if (!first) setEntrance("tossed");
          observer.disconnect();
        } else {
          setEntrance("waiting");
        }
        first = false;
      },
      { threshold: 0.2 },
    );
    observer.observe(table);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // The swipe hint: once, on phones only, when the pile is properly in view.
  useEffect(() => {
    const table = tableRef.current;
    if (!table || reducedMotion || count < 2 || typeof IntersectionObserver === "undefined") return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (!entry.isIntersecting || hintDone.current || !isPile()) return;
        timer = window.setTimeout(() => {
          if (hintDone.current) return;
          hintDone.current = true;
          // Drops the landing animation, so it can't replay when the hint ends.
          setEntrance("laid");
          setHinting(true);
        }, HINT_DELAY_MS);
      },
      { threshold: 0.7 },
    );
    observer.observe(table);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [reducedMotion, count]);

  if (count === 0) return null;

  const stopHint = () => {
    hintDone.current = true;
    setHinting(false);
  };
  const move = (i: number, x: number, y: number) => setOffsets((o) => ({ ...o, [i]: { x, y } }));

  /** Sends the top print off to one side, then slides it back in underneath. */
  const flick = (dir: 1 | -1) => {
    if (flying.current || count < 2) return;
    stopHint();
    flying.current = true;
    const top = order[order.length - 1];
    move(top, dir * 340, 0);
    window.setTimeout(
      () => {
        setOrder((o) => [top, ...o.filter((i) => i !== top)]);
        move(top, 0, 0);
        flying.current = false;
      },
      reducedMotion ? 0 : FLY_MS,
    );
  };

  const onPointerDown = (e: PointerEvent, i: number) => {
    if (e.button !== 0 || flying.current) return;
    stopHint();
    const from = offsets[i] ?? { x: 0, y: 0 };
    grab.current = { x: e.clientX, y: e.clientY, fromX: from.x, fromY: from.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(i);
    if (!isPile()) setOrder((o) => [...o.filter((n) => n !== i), i]);
  };

  const onPointerMove = (e: PointerEvent, i: number) => {
    if (held !== i) return;
    const g = grab.current;
    // In the pile only sideways counts: up and down still scrolls the page.
    move(i, g.fromX + e.clientX - g.x, isPile() ? 0 : g.fromY + e.clientY - g.y);
  };

  const onPointerUp = (e: PointerEvent, i: number) => {
    if (held !== i) return;
    setHeld(null);
    if (!isPile()) return;
    const dx = e.clientX - grab.current.x;
    if (Math.abs(dx) > FLICK_PX || Math.abs(dx) < 5) flick(dx < 0 ? -1 : 1);
    else move(i, 0, 0);
  };

  const onPointerCancel = (i: number) => {
    if (held !== i) return;
    setHeld(null);
    if (isPile()) move(i, 0, 0);
  };

  return (
    <section id="gallery" className="scroll-mt-20 overflow-hidden bg-white pt-14 sm:pt-16">
      <SectionHeading eyebrow={eyebrow} title={title} />
      <p className="mt-2 hidden px-4 text-center text-sm text-neutral-600 md:block">Go on, move them.</p>

      <div ref={tableRef} className={`photo-table relative mx-auto mt-8 max-w-6xl ${entrance}`}>
        {prints.map((photo, i) => {
          const { left, top, tilt } = SPOTS[i];
          const { x, y } = offsets[i] ?? { x: 0, y: 0 };
          return (
            <div
              key={photo.image}
              onPointerDown={(e) => onPointerDown(e, i)}
              onPointerMove={(e) => onPointerMove(e, i)}
              onPointerUp={(e) => onPointerUp(e, i)}
              onPointerCancel={() => onPointerCancel(i)}
              className={`print ${held === i ? "print-held" : ""} ${hinting && order[count - 1] === i ? "print-hint" : ""}`}
              style={
                {
                  "--left": `${left}%`,
                  "--top": `${top}%`,
                  "--delay": `${i * 90}ms`,
                  "--from": i % 2 ? "60vw" : "-60vw",
                  zIndex: order.indexOf(i) + 1,
                  transform: `translate(${x}px, ${y}px) rotate(${held === i ? 0 : tilt}deg)`,
                } as CSSProperties
              }
            >
              <img src={photo.image} alt={photo.alt} width={720} height={960} draggable={false} loading="lazy" className="aspect-[3/4] w-full object-cover" />
            </div>
          );
        })}

        {hinting && (
          <span aria-hidden="true" className="swipe-finger" onAnimationEnd={() => setHinting(false)}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="white" stroke="#171717" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
              <path d="M9 11.5V4.75a1.75 1.75 0 0 1 3.5 0V10l5.1 1a2.6 2.6 0 0 1 2.1 2.9l-.5 3.7A5 5 0 0 1 14.2 22h-1.6a5 5 0 0 1-3.9-1.9l-4-5a1.7 1.7 0 0 1 2.5-2.3L9 14.5z" />
            </svg>
          </span>
        )}
      </div>

      {count > 1 && (
        <div className="mt-5 text-center md:hidden">
          <button
            type="button"
            onClick={() => flick(1)}
            className="rounded-full px-5 py-2.5 text-sm font-bold text-pink-700 ring-2 ring-inset ring-pink-300 transition-colors hover:bg-pink-50"
          >
            Next photo
          </button>
        </div>
      )}
    </section>
  );
}
