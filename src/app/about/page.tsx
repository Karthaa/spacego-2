import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/InfoPage";

export const metadata: Metadata = {
  title: "About SpaceGo",
  description:
    "SpaceGo is a marketplace for flexible spaces in Kochi: coworking desks, offices, meeting and training rooms, studios, event spaces, auditoriums and parking.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage
      title="About SpaceGo"
      intro="SpaceGo helps you find a space for work, meetings and events, and book it directly with the people who run it. We are starting in Kochi."
    >
      <section>
        <h2>Every kind of space in one search</h2>
        <p>
          Coworking desks, private offices, meeting rooms, training rooms, studios, event spaces,
          auditoriums and parking sit side by side, so you can compare them by area, price and
          capacity on a map or a list.
        </p>
      </section>
      <section>
        <h2>Only checks that were actually made</h2>
        <p>
          Every listing is reviewed by SpaceGo before it is published. A verification badge appears
          only when our team has recorded a dated check, such as the host&apos;s identity, their right
          to let the space, or a tested internet speed. Reviews can only be written after a confirmed
          booking.
        </p>
      </section>
      <section>
        <h2>How booking works</h2>
        <ul>
          <li>Send a booking request, or book straight away where a space offers Instant Book.</li>
          <li>The host confirms, and you can follow every change on your bookings page.</li>
          <li>
            SpaceGo does not take payment online yet. You pay the host the total shown, which includes a
            10% service fee. See <Link href="/fees">fees, payment and cancellations</Link>.
          </li>
        </ul>
      </section>
      <section>
        <h2>For hosts</h2>
        <p>
          <Link href="/owner/spaces/new">List a ready space</Link>, or{" "}
          <Link href="/activation">ask us to help activate an empty property</Link>.
        </p>
      </section>
      <section>
        <h2>Get in touch</h2>
        <p>
          Questions, partnerships or press: see the <Link href="/contact">contact page</Link>.
        </p>
      </section>
    </InfoPage>
  );
}
