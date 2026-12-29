import homeData from "../data/home.json";
import galleryData from "../data/gallery.json";
import bookingData from "../data/event-booking.json";
import type { EventBookingData, GalleryData, HomeData } from "../types";
import Hero from "../components/home/Hero";
import EventFaq from "../components/event/EventFaq";
import PhotoTable from "../components/home/PhotoTable";
import EventTypes from "../components/home/EventTypes";
import PackagePrices from "../components/home/PackagePrices";
import StyleOptions from "../components/home/StyleOptions";
import ClientLogos from "../components/layout/ClientLogos";

const home = homeData as HomeData;
const gallery = galleryData as GalleryData;
const booking = bookingData as EventBookingData;

/** Enough to settle the usual doubts; the rest are on the event page. */
const HOME_FAQS = 5;

/**
 * Events first: the offer, who has booked, guests enjoying it, drawings beside
 * their guests, the kinds of event, the prices, then the usual questions. Commissioning a drawing is the second door, at the end.
 * Only the logos scroll by themselves; the guest photos are prints to play with.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <ClientLogos />
      <PhotoTable photos={gallery.eventPhotos} eyebrow={home.photosEyebrow} title={home.photosTitle} />
      <EventTypes />
      <PackagePrices />
      <div className="bg-white pb-16 sm:pb-20">
        <EventFaq data={booking} title={home.faqTitle} limit={HOME_FAQS} />
      </div>
      <StyleOptions />
    </>
  );
}
