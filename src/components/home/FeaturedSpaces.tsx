"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Search } from "lucide-react";
import type { Space } from "@/types";
import { SpaceCard } from "@/components/common/SpaceCard";
import { buttonClasses } from "@/components/ui/Button";
import { SectionHeader } from "@/components/home/SectionHeader";
import { SpaceCardSkeleton } from "@/components/ui/Skeleton";
import { CATEGORIES, CATEGORY_IDS, categoryLabel } from "@/lib/categories";
import { isDirectoryListing, mixByType } from "@/lib/directory";
import { cn } from "@/lib/utils";

const SHOWN = 8;

function CardGrid({ spaces }: { spaces: Space[] }) {
  return (
    <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {spaces.map((space, index) => (
        // Phones show the first four, so the page doesn't turn into one long list.
        <li key={space.id} className={index >= 4 ? "hidden sm:block" : undefined}>
          <SpaceCard space={space} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Home listings. Bookable spaces come first under "Spaces you can book".
 * Directory listings (real venues not on SpaceGo yet) get their own section,
 * mixed across types and filterable by type, so every kind of space shows.
 */
export function FeaturedSpaces({ spaces, loading = false }: { spaces: Space[]; loading?: boolean }) {
  const bookable = useMemo(() => spaces.filter((s) => !isDirectoryListing(s)), [spaces]);
  const directory = useMemo(() => spaces.filter(isDirectoryListing), [spaces]);

  if (loading && spaces.length === 0) {
    return (
      <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <SectionHeader id="featured-heading" title="Spaces across Kochi" />
        {/* The page renders before the listings arrive: hold their place. */}
        <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          <li className="sr-only" role="status">
            Loading spaces
          </li>
          {[0, 1, 2, 3].map((n) => (
            <li key={n} aria-hidden="true">
              <SpaceCardSkeleton />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (spaces.length === 0) {
    return (
      <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <SectionHeader
          id="featured-heading"
          title="Spaces you can book"
          description="Listed by SpaceGo hosts, with the host's price per hour, day or month."
        />
        {/* No published spaces yet: say so plainly and offer the two useful next steps. */}
        <div className="mt-8 grid gap-6 rounded-xl border border-line bg-surface p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-xl">
            <p className="text-lg font-semibold text-ink">New spaces are being added</p>
            <p className="mt-2 text-base text-ink-muted">
              Hosts are listing desks, rooms, halls and parking now. Tell us the area and size you need and we&apos;ll look for a
              match, or list your own space and be one of the first hosts.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/discover" className={buttonClasses({ variant: "ink", size: "lg" })}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Search by area
            </Link>
            <Link href="/owner/spaces/new" className={buttonClasses({ variant: "outline", size: "lg" })}>
              <Building2 className="h-4 w-4" aria-hidden="true" />
              List your space
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      {bookable.length > 0 && (
        <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <SectionHeader
            id="featured-heading"
            title="Spaces you can book"
            description="Listed by SpaceGo hosts, with the host's price per hour, day or month."
            action={{ href: "/spaces", label: "See all spaces" }}
          />
          <CardGrid spaces={mixByType(bookable, CATEGORY_IDS, SHOWN)} />
        </section>
      )}
      {directory.length > 0 && (
        <DirectorySection spaces={directory} headingId={bookable.length > 0 ? "directory-heading" : "featured-heading"} />
      )}
    </>
  );
}

function DirectorySection({ spaces, headingId }: { spaces: Space[]; headingId: string }) {
  const [type, setType] = useState<string>("all");
  const types = useMemo(
    () => CATEGORIES.filter((c) => spaces.some((s) => s.category === c.id)).map((c) => c.id),
    [spaces]
  );
  const shown = useMemo(
    () =>
      type === "all"
        ? mixByType(spaces, CATEGORY_IDS, SHOWN)
        : spaces.filter((s) => s.category === type).slice(0, SHOWN),
    [spaces, type]
  );
  const countFor = (id: string) => (id === "all" ? spaces.length : spaces.filter((s) => s.category === id).length);

  return (
    <section aria-labelledby={headingId} className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
      <SectionHeader
        id={headingId}
        eyebrow="Kochi's spaces, in one place"
        title="Find the right venue"
        description="Real coworking spaces, auditoriums, event venues and car parks across Kochi. Most haven't joined SpaceGo yet: ask for one and we'll invite the venue to list it."
        action={{ href: type === "all" ? "/spaces" : `/spaces?category=${type}`, label: `See all ${countFor(type)}` }}
      />

      {types.length > 1 && (
        <div
          role="group"
          aria-label="Show spaces of one type"
          className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {["all", ...types].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setType(id)}
              aria-pressed={type === id}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-150",
                type === id
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-ink hover:border-line-strong"
              )}
            >
              {id === "all" ? "All types" : categoryLabel(id)}
              <span className={cn("tabular-nums", type === id ? "text-canvas/70" : "text-ink-subtle")}>{countFor(id)}</span>
            </button>
          ))}
        </div>
      )}

      <CardGrid spaces={shown} />
    </section>
  );
}
