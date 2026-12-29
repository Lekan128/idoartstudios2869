import { Link } from "react-router-dom";
import type { EventBookingData } from "../../types";

interface Props {
  data: EventBookingData;
  /** Replaces the usual heading. */
  title?: string;
  /** Shows only the first few, with a link to the rest on the event page. */
  limit?: number;
}

/** Planner questions. Native disclosures, so every answer is in the page for search engines. */
export default function EventFaq({ data, title, limit }: Props) {
  if (!data.faqs?.length) return null;

  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pt-14 sm:px-6 sm:pt-16">
      <h2 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">{title ?? data.faqTitle}</h2>
      <div className="mt-6 divide-y divide-pink-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-pink-100">
        {data.faqs.slice(0, limit).map((faq) => (
          <details key={faq.question} className="group">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 font-bold text-neutral-900 hover:bg-pink-50/60 [&::-webkit-details-marker]:hidden">
              {faq.question}
              <span aria-hidden="true" className="shrink-0 text-lg leading-6 text-pink-600 transition-transform group-open:rotate-45 motion-reduce:transition-none">
                +
              </span>
            </summary>
            <p className="px-5 pb-4 text-neutral-700">{faq.answer}</p>
          </details>
        ))}
      </div>
      {limit !== undefined && limit < data.faqs.length && (
        <p className="mt-5 text-center">
          <Link to="/spot-on-caricature/#faq" className="text-sm font-bold text-pink-700 underline-offset-4 hover:underline">
            See all {data.faqs.length} questions
          </Link>
        </p>
      )}
    </section>
  );
}
