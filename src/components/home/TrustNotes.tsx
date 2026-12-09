import React from "react";
import { SectionHeader } from "@/components/home/SectionHeader";

/** Plain statements about how the product works today; no unverifiable claims. */
const NOTES = [
  {
    title: "Hosts confirm every request",
    body: "Unless a space offers Instant Book, nothing is booked until the host approves it.",
  },
  {
    title: "The full price up front",
    body: "You see the host's rate and the 10% service fee before you send a request.",
  },
  {
    title: "Exact address after confirmation",
    body: "Listings show the approximate area. The host shares the address once your booking is confirmed.",
  },
  {
    title: "Badges you can check",
    body: "A SpaceGo badge appears only when our team has recorded a dated check, listed on the space's page.",
  },
];

export function TrustNotes() {
  return (
    <section aria-labelledby="trust-heading" className="mt-16 border-y border-line bg-surface sm:mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeader id="trust-heading" title="What you can count on" />
        <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {NOTES.map(({ title, body }) => (
            <li key={title} className="border-l-2 border-accent pl-4">
              <h3 className="text-base font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-base text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
