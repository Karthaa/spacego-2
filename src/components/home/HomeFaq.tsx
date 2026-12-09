import React from "react";
import { ChevronDown } from "lucide-react";
import { SectionHeader } from "@/components/home/SectionHeader";
import { jsonLdString } from "@/lib/seo/jsonld";

// Every answer restates what the terms, the listing page and /ai already say.
const FAQ = [
  {
    q: "How does booking work?",
    a: "Pick a space, choose the date, time and number of people, and send a booking request. The host accepts or declines it. Spaces marked Instant Book are confirmed as soon as SpaceGo checks the time is free.",
  },
  {
    q: "What does \"Not on SpaceGo yet\" mean?",
    a: "It marks a real venue in Kochi that hasn't joined SpaceGo, so it has no prices and can't be booked here. Its page shows where the details come from. Tap Ask SpaceGo for this space and we'll invite the venue to list it, and let you know when you can book.",
  },
  {
    q: "How do I pay?",
    a: "SpaceGo doesn't take payment online yet. You see the host's price and the 10% service fee before you book, then pay the host that total at the space or as you agree. If the host cancels, or you cancel in time, you get it all back within 7 days.",
  },
  {
    q: "What if I need to cancel?",
    a: "Each listing shows the host's cancellation policy next to the price. Flexible is free up to 24 hours before, Moderate up to 3 days before, and Strict up to 7 days before. After that the host may keep half (Flexible, Moderate) or all (Strict) of their price, and the service fee is always refunded.",
  },
  {
    q: "Why can't I see the exact address?",
    a: "Listings show the approximate area to protect hosts. The street address and your access details appear in your bookings once the host confirms.",
  },
  {
    q: "Can I really book from ChatGPT or Claude?",
    a: "Yes. Add the SpaceGo connector to an assistant that supports MCP and ask for a space in your own words. It searches, checks the time and the price, and gives you a link with the booking filled in. You send the booking yourself on SpaceGo.",
  },
  {
    q: "What do the SpaceGo badges mean?",
    a: "A badge means the SpaceGo team recorded a specific check on a specific date. The listing shows what was checked and when. It is not a guarantee, and conditions can change after a check.",
  },
  {
    q: "How do I list my space?",
    a: "Create an account and choose List your space. Add photos, prices, capacity and opening hours, and pick a cancellation policy. Listing is free and SpaceGo takes 0% brokerage, so you keep your full price. SpaceGo reviews every listing before it goes live.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

/** Home FAQ: native disclosure widgets (keyboard and screen reader friendly), plus FAQPage data. */
export function HomeFaq() {
  return (
    <section aria-labelledby="faq-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
        <SectionHeader
          id="faq-heading"
          title="Good to know"
          description="How booking, payment and cancellations work on SpaceGo."
          className="self-start sm:items-start lg:sticky lg:top-24"
        />
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-ink-subtle transition-transform duration-150 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-5 pr-9 text-base text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
    </section>
  );
}
