import homeData from "../data/home.json";
import galleryData from "../data/gallery.json";
import type { GalleryData, HomeData } from "../types";
import Hero from "../components/home/Hero";
import EventPhotoStrip from "../components/event/EventPhotoStrip";
import EventTypes from "../components/home/EventTypes";
import PackagePrices from "../components/home/PackagePrices";
import GallerySlideshow from "../components/home/GallerySlideshow";
import StyleOptions from "../components/home/StyleOptions";
import ClientLogos from "../components/layout/ClientLogos";

const home = homeData as HomeData;
const gallery = galleryData as GalleryData;

/**
 * Events first: the offer, guests enjoying it, who has booked, their kind of event,
 * the prices, then samples. Commissioning a drawing is the second door, at the end.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <div className="bg-white pt-4 sm:pt-6">
        <EventPhotoStrip photos={gallery.eventPhotos} label={home.photosLabel} />
      </div>
      <ClientLogos />
      <EventTypes />
      <PackagePrices />
      <div className="pt-12 sm:pt-16">
        <GallerySlideshow items={gallery.items} eyebrow={home.galleryEyebrow} title={home.galleryTitle} portrait />
      </div>
      <StyleOptions />
    </>
  );
}
