import { useState } from "react";
import type { GalleryItem } from "../../types";

interface Props {
  photos: GalleryItem[];
  /** Names the row for screen readers. */
  label: string;
  /** Smaller photos, for the event page, where the prices must stay close by. */
  compact?: boolean;
}

/**
 * Guests with their caricatures, in one edge-to-edge row. With a mouse it drifts
 * slowly, pausing on hover or with the button; on phones, and for anyone who has
 * asked for less motion, it stands still and is swiped (see .photo-strip in
 * index.css). It's atmosphere, so nothing here is needed to book: people tend to
 * miss whatever a moving row says.
 */
export default function EventPhotoStrip({ photos, label, compact = false }: Props) {
  const [paused, setPaused] = useState(false);
  if (!photos?.length) return null;

  const size = compact ? "w-32 sm:w-52" : "w-52 sm:w-72";

  return (
    <div className="relative">
      <div className="photo-strip" role="group" aria-label={label} tabIndex={0}>
        <div className="photo-strip-track" style={paused ? { animationPlayState: "paused" } : undefined}>
          {/* The second copy makes the drift loop seamlessly; it's hidden when the row is swiped. */}
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1 || undefined}
              className={`shrink-0 gap-3 pr-3 sm:gap-4 sm:pr-4 ${copy === 1 ? "photo-strip-copy" : "flex"}`}
            >
              {photos.map((photo) => (
                <li key={photo.image} className={`${size} aspect-[3/4] shrink-0 snap-start overflow-hidden rounded-2xl bg-pink-50`}>
                  <img
                    src={photo.image}
                    alt={copy === 1 ? "" : photo.alt}
                    width={720}
                    height={960}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play moving photos" : "Pause moving photos"}
        className="photo-strip-toggle absolute bottom-3 left-4 h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
        </svg>
      </button>
    </div>
  );
}
