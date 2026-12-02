import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, InfoPage } from "@/components/layout/InfoPage";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using SpaceGo as a guest or a host.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const email = contactEmail();
  return (
    <InfoPage
      title="Terms of use"
      updated="2 December 2026"
      intro="These terms apply when you use SpaceGo, as a guest looking for a space or as a host listing one. By creating an account or making a booking request, you agree to them."
    >
      <section>
        <h2>What SpaceGo is</h2>
        <p>
          SpaceGo is a marketplace that connects guests with hosts who offer spaces. The agreement to use
          a space is between the guest and the host. SpaceGo does not own or run the spaces listed.
        </p>
      </section>
      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be at least 18 and give accurate details.</li>
          <li>Keep your sign-in details private. You are responsible for what happens on your account.</li>
        </ul>
      </section>
      <section>
        <h2>Bookings and payment</h2>
        <ul>
          <li>
            A booking request is confirmed only when the host accepts it, unless the listing offers
            Instant Book.
          </li>
          <li>
            SpaceGo does not take payment at present. You pay the host directly, and any refund is agreed
            with the host.
          </li>
          <li>
            Each listing shows the host&apos;s cancellation policy (flexible, moderate or strict) next to the
            price. Hosts agree to honour the policy they choose. Where none is shown, agree cancellation
            terms with the host before you book.
          </li>
          <li>Prices are set by hosts. Check the listing and confirm any extra charges with the host.</li>
        </ul>
      </section>
      <section>
        <h2>Hosts</h2>
        <ul>
          <li>
            You must have the right to let the space, and it must be safe and allowed for the use you
            list it for.
          </li>
          <li>Keep your listing accurate, including prices, capacity, photos and opening hours.</li>
          <li>Follow the laws that apply to your space and to the people you host.</li>
          <li>SpaceGo reviews every listing and may decline, pause or remove one.</li>
        </ul>
      </section>
      <section>
        <h2>Verification badges</h2>
        <p>
          A badge means the SpaceGo team recorded a specific check on a specific date. It is not a
          guarantee about the space or the host, and conditions can change after a check.
        </p>
      </section>
      <section>
        <h2>Reviews and content</h2>
        <ul>
          <li>Reviews must be honest and about a real, confirmed booking.</li>
          <li>
            You keep ownership of what you post, and allow SpaceGo to show it on the service so the
            marketplace can work.
          </li>
          <li>We may remove content that is false, abusive, unlawful or breaks these terms.</li>
        </ul>
      </section>
      <section>
        <h2>What is not allowed</h2>
        <ul>
          <li>Fake listings, bookings or reviews.</li>
          <li>Using SpaceGo to harass anyone, or for anything unlawful.</li>
          <li>Scraping, overloading or trying to break into the service.</li>
        </ul>
      </section>
      <section>
        <h2>Liability</h2>
        <p>
          SpaceGo is provided as it is. As far as the law allows, SpaceGo is not liable for the condition
          of a space, for what happens during a booking, or for losses that arise from an agreement
          between a guest and a host. Nothing in these terms limits a liability that cannot be limited by
          law.
        </p>
      </section>
      <section>
        <h2>Ending your use</h2>
        <p>
          You can stop using SpaceGo and ask us to delete your account at any time. We may suspend an
          account that breaks these terms.
        </p>
      </section>
      <section>
        <h2>Law</h2>
        <p>
          These terms are governed by the laws of India, and the courts at Kochi (Ernakulam), Kerala,
          have jurisdiction.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          For questions about these terms, <ContactLine email={email} />. See also our{" "}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>
    </InfoPage>
  );
}
