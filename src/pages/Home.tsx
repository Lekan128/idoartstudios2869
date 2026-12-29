import homeData from "../data/home.json";
import galleryData from "../data/gallery.json";
import type { GalleryData, HomeData } from "../types";
import Hero from "../components/home/Hero";
import PhotoTable from "../components/home/PhotoTable";
import EventTypes from "../components/home/EventTypes";
import PackagePrices from "../components/home/PackagePrices";
import GalleryGrid from "../components/home/GalleryGrid";
import StyleOptions from "../components/home/StyleOptions";
import ClientLogos from "../components/layout/ClientLogos";

const home = homeData as HomeData;
const gallery = galleryData as GalleryData;

/**
 * Events first: the offer, who has booked, guests enjoying it, the kinds of event,
 * the prices, then samples. Commissioning a drawing is the second door, at the end.
 * Nothing scrolls by itself: the guest photos are prints the visitor can play with.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <ClientLogos still />
      <PhotoTable photos={gallery.eventPhotos} eyebrow={home.photosEyebrow} title={home.photosTitle} />
      <EventTypes />
      <PackagePrices />
      <GalleryGrid items={gallery.items} eyebrow={home.galleryEyebrow} title={home.galleryTitle} />
      <StyleOptions />
    </>
  );
}
