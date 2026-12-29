import type { GalleryItem } from "../../types";
import SectionHeading from "./SectionHeading";

interface Props {
  items: GalleryItem[];
  eyebrow: string;
  title: string;
}

/** The homepage gallery, standing still with every sample in view: the guest photos are the page's one moving row. */
export default function GalleryGrid({ items, eyebrow, title }: Props) {
  if (!items?.length) return null;

  return (
    <section id="gallery" className="scroll-mt-20 bg-white py-16 sm:py-20">
      <SectionHeading eyebrow={eyebrow} title={title} />
      <ul className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-6 md:grid-cols-4">
        {items.map((item) => (
          <li key={item.image} className="aspect-[3/4] overflow-hidden rounded-2xl border border-pink-100 bg-pink-50">
            <img src={item.image} alt={item.alt} loading="lazy" className="h-full w-full object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
