import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, InfoPage } from "@/components/layout/InfoPage";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal data SpaceGo collects, why, who it is shared with, and your rights.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const email = contactEmail();
  return (
    <InfoPage
      title="Privacy policy"
      updated="2 December 2026"
      intro="SpaceGo is a marketplace for booking flexible spaces, operated from Kochi, Kerala, India. This policy explains what we collect, why, and the choices you have."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your account:</strong> your name, email address, phone number if you add one, and
            whether you are a guest or a host. Passwords are handled by our authentication provider and
            stored only as a secure hash; we never see them.
          </li>
          <li>
            <strong>Bookings and enquiries:</strong> the space, dates, number of people, your messages
            and the status history of each request.
          </li>
          <li>
            <strong>Listings (hosts):</strong> the details and photos you publish, the address and map
            pin, and any verification documents you upload. Documents are visible only to you and the
            SpaceGo review team, never to guests. The exact pin and street address are shown publicly
            only if you choose that; otherwise guests see the area until a booking is confirmed.
          </li>
          <li>
            <strong>Reviews, reports and saved spaces</strong> that you create.
          </li>
          <li>
            <strong>Searches:</strong> the area and type of space searched, recorded without your account
            or IP address, to understand demand.
          </li>
        </ul>
      </section>
      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To run your account and let you book, host and review spaces.</li>
          <li>To pass a booking request to the host, and the host&apos;s reply back to you.</li>
          <li>To review listings and keep the marketplace safe, including handling reports.</li>
          <li>To limit abuse, for example how many enquiries one email address can send in an hour.</li>
        </ul>
        <p>We do not sell your personal data, show advertising, or use advertising or tracking cookies.</p>
      </section>
      <section>
        <h2>Who can see it</h2>
        <ul>
          <li>
            <strong>Hosts</strong> see the name, contact details and messages you send with a booking request
            for their space.
          </li>
          <li>
            <strong>Guests</strong> see what a host publishes on a listing, and the host&apos;s name.
          </li>
          <li>
            <strong>The SpaceGo team</strong> can see what is needed to review listings, resolve reports and
            support you.
          </li>
        </ul>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>We use a small number of providers to run SpaceGo, each only for its stated purpose:</p>
        <ul>
          <li>Supabase: database, sign-in and file storage.</li>
          <li>Cloudflare: hosting and delivery of the website.</li>
          <li>MapTiler and OpenFreeMap: maps and turning addresses into map locations.</li>
        </ul>
        <p>Their servers may be outside India.</p>
      </section>
      <section>
        <h2>Cookies and local storage</h2>
        <p>
          We use cookies only to keep you signed in, and your browser&apos;s local storage to remember
          choices such as light or dark mode.
        </p>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <p>
          We keep your data while your account is open. When you ask us to delete your account, we
          delete or anonymise your personal data, except records we must keep by law or to resolve an
          open dispute.
        </p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          Under India&apos;s Digital Personal Data Protection Act, 2023, you can ask to see the personal
          data we hold about you, correct it, or delete it, and you can raise a grievance with us. To do
          any of these, <ContactLine email={email} /> from the address on your account.
        </p>
      </section>
      <section>
        <h2>Children</h2>
        <p>SpaceGo is for people aged 18 and over. We do not knowingly collect data from children.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>
          If we change this policy, we will update the date above, and tell account holders about
          significant changes. See also our <Link href="/terms">terms of use</Link>.
        </p>
      </section>
    </InfoPage>
  );
}
