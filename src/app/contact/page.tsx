import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/InfoPage";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact SpaceGo for help with a booking, a listing, privacy requests or partnerships.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const email = contactEmail();
  return (
    <InfoPage title="Contact us" intro="Help with a booking, a listing, privacy requests or partnerships.">
      <section>
        <h2>Email</h2>
        {email ? (
          <p>
            Write to <a href={`mailto:${email}`}>{email}</a>. Include your booking reference or the
            listing link if your message is about one, so we can help faster.
          </p>
        ) : (
          <p>Our support address is being set up. Please check back shortly.</p>
        )}
      </section>
      <section>
        <h2>Who runs SpaceGo</h2>
        <p>
          SpaceGo is founded, designed and built by <strong>SREEHARI S KARTHA</strong>, from Kochi, Kerala.
          SpaceGo is running as a trial in Kochi first. To list a space, partner with us or share
          feedback, write to the address above, or find the founder on{" "}
          <a href="https://github.com/Karthaa" target="_blank" rel="noopener noreferrer">
            GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          or{" "}
          <a href="https://www.linkedin.com/in/sreehariskartha/" target="_blank" rel="noopener noreferrer">
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </section>
      <section>
        <h2>A problem with a listing</h2>
        <p>
          If a listing looks wrong or unsafe, use <strong>Report this listing</strong> on its page. Reports
          go straight to the SpaceGo review team.
        </p>
      </section>
      <section>
        <h2>A booking</h2>
        <p>
          Your requests and their status are on <Link href="/dashboard/bookings">your bookings page</Link>.
          For anything about the space itself, the host is the best first contact.
        </p>
      </section>
      <section>
        <h2>Privacy requests</h2>
        <p>
          To see, correct or delete your personal data, email us from the address on your account. Read
          more in our <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>
    </InfoPage>
  );
}
