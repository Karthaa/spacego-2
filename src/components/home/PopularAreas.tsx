import React from "react";
import Link from "next/link";
import { KNOWN_PLACES } from "@/lib/geo/places";

// The Kochi areas people search most: one tap opens the map and list there.
const AREAS = [
  "Kakkanad, Kochi",
  "Infopark, Kochi",
  "Edappally, Kochi",
  "MG Road, Kochi",
  "Kaloor, Kochi",
  "Vyttila, Kochi",
  "Palarivattom, Kochi",
  "Fort Kochi",
];

function areaHref(label: string): string | null {
  const place = KNOWN_PLACES.find((p) => p.label === label);
  if (!place) return null;
  const params = new URLSearchParams({ lat: place.lat.toFixed(5), lng: place.lng.toFixed(5), near: place.label });
  return `/discover?${params.toString()}`;
}

/** A row of area shortcuts under the home search bar. */
export function PopularAreas() {
  const links = AREAS.map((label) => ({ label, short: label.replace(/, Kochi$/, ""), href: areaHref(label) })).filter(
    (a): a is { label: string; short: string; href: string } => a.href !== null
  );

  return (
    <nav aria-label="Popular areas in Kochi" className="mx-auto mt-5 max-w-5xl">
      <ul className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        <li className="mr-1 shrink-0 text-sm font-medium text-ink-muted">Popular:</li>
        {links.map((a) => (
          <li key={a.label} className="shrink-0">
            <Link
              href={a.href}
              className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors duration-150 hover:border-ink hover:bg-surface-muted pointer-coarse:min-h-11"
            >
              {a.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
