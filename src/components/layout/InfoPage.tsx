import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";

/**
 * Shell for the plain-text pages (about, contact, privacy, terms): the site
 * navigation, a readable column and the footer. Server Component.
 */
export function InfoPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro?: string;
  /** "2 December 2026": shown as "Last updated …" on legal pages. */
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <header className="mb-10 border-b border-line pb-8">
          <h1 className="font-display text-3xl leading-[1.08] text-ink sm:text-[2.6rem]">{title}</h1>
          {intro && <p className="mt-4 max-w-2xl text-lg text-ink-muted">{intro}</p>}
          {updated && <p className="mt-4 text-sm text-ink-subtle">Last updated {updated}</p>}
        </header>
        <div className="space-y-8 text-base leading-relaxed text-ink-muted [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1 [&_p+p]:mt-3 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

/** "email us at …" when a contact address is configured, otherwise the contact page. */
export function ContactLine({ email }: { email: string | null }) {
  if (email) {
    return (
      <>
        email <a href={`mailto:${email}`}>{email}</a>
      </>
    );
  }
  return (
    <>
      use the <Link href="/contact">contact page</Link>
    </>
  );
}
