import type { EventBookingData } from "../../types";

/** Planner questions. Native disclosures, so every answer is in the page for search engines. */
export default function EventFaq({ data }: { data: EventBookingData }) {
  if (!data.faqs?.length) return null;

  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pt-14 sm:px-6 sm:pt-16">
      <h2 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">{data.faqTitle}</h2>
      <div className="mt-6 divide-y divide-pink-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-pink-100">
        {data.faqs.map((faq) => (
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
    </section>
  );
}
