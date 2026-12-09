import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { CancellationTable, FeeExample, TermsGroups } from "@/components/terms/HostTerms";
import { GUEST_TERMS, HOST_COMMISSION_PERCENT, HOST_TERMS, SERVICE_FEE_PERCENT, TERMS_UPDATED } from "@/lib/host-terms";

export const metadata: Metadata = {
  title: "Fees, payment and cancellations",
  description: `Free to list, ${HOST_COMMISSION_PERCENT}% brokerage from hosts and a ${SERVICE_FEE_PERCENT}% service fee for guests. How payment, cancellations and refunds work on SpaceGo.`,
  alternates: { canonical: "/fees" },
};

const AT_A_GLANCE = [
  { figure: "₹0", label: "to list a space", detail: "No joining or monthly fee" },
  { figure: `${HOST_COMMISSION_PERCENT}%`, label: "brokerage from hosts", detail: "You keep your full price" },
  { figure: `${SERVICE_FEE_PERCENT}%`, label: "service fee for guests", detail: "Shown before they book" },
];

export default function FeesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <header className="border-b border-line pb-8">
          <h1 className="font-display text-3xl leading-[1.08] text-ink sm:text-[2.6rem]">
            Fees, payment and cancellations
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-muted">
            What hosts earn, what guests pay, and what happens when plans change. The same terms apply to every
            space on SpaceGo.
          </p>
          <p className="mt-4 text-sm text-ink-subtle">Last updated {TERMS_UPDATED}</p>
        </header>

        <section aria-label="At a glance" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {AT_A_GLANCE.map((item) => (
            <div key={item.label} className="rounded-lg border border-line bg-surface p-5">
              <p className="font-display text-4xl text-ink">{item.figure}</p>
              <p className="mt-1 text-base font-medium text-ink">{item.label}</p>
              <p className="mt-1 text-sm text-ink-muted">{item.detail}</p>
            </div>
          ))}
        </section>

        <section aria-labelledby="hosts-heading" className="mt-14">
          <h2 id="hosts-heading" className="font-display text-2xl text-ink sm:text-3xl">
            For hosts
          </h2>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
            <TermsGroups groups={HOST_TERMS} />
            <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <FeeExample />
              <Link href="/owner/spaces/new" className="inline-flex h-12 w-full items-center justify-center rounded-full bg-accent px-6 text-base font-medium text-accent-ink hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                List your space
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="cancellation-heading" className="mt-14">
          <h2 id="cancellation-heading" className="font-display text-2xl text-ink sm:text-3xl">
            Cancellation policies
          </h2>
          <p className="mt-3 max-w-2xl text-base text-ink-muted">
            Each host picks one policy per listing. It appears next to the price, so guests know before they book.
            Late charges come from the host&apos;s price only.
          </p>
          <CancellationTable className="mt-6" />
        </section>

        <section aria-labelledby="guests-heading" className="mt-14">
          <h2 id="guests-heading" className="font-display text-2xl text-ink sm:text-3xl">
            For guests
          </h2>
          <TermsGroups groups={GUEST_TERMS} className="mt-6 max-w-3xl" />
        </section>

        <p className="mt-14 border-t border-line pt-8 text-base text-ink-muted">
          These points are part of our{" "}
          <Link href="/terms" className="font-medium text-accent underline underline-offset-2">
            terms of use
          </Link>
          . Questions? See the{" "}
          <Link href="/contact" className="font-medium text-accent underline underline-offset-2">
            contact page
          </Link>
          .
        </p>
      </main>
      <Footer />
    </div>
  );
}
