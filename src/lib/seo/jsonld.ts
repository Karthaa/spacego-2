import type { PublicSpaceSummary } from "@/lib/data/public-spaces";
import { categoryLabel } from "@/lib/categories";

/**
 * schema.org structured data (JSON-LD). Only facts SpaceGo actually holds are
 * included: a rating appears only when real reviews exist and never on a demo
 * listing, and a street address only when the host made it public.
 */

type JsonLd = Record<string, unknown>;

/** Serialise for a <script type="application/ld+json"> block; "<" is escaped so the text can't close the tag. */
export function jsonLdString(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function siteJsonLd(origin: string): JsonLd[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: "SpaceGo",
      url: origin,
      logo: `${origin}/apple-icon`,
      areaServed: { "@type": "City", name: "Kochi" },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: "SpaceGo",
      url: origin,
      publisher: { "@id": `${origin}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${origin}/spaces?location={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function spaceJsonLd(space: PublicSpaceSummary, origin: string): JsonLd[] {
  const url = `${origin}/spaces/${encodeURIComponent(space.id)}`;
  const address: JsonLd = { "@type": "PostalAddress" };
  if (space.address) address.streetAddress = space.address;
  if (space.city) address.addressLocality = space.city;
  if (space.state) address.addressRegion = space.state;
  if (space.country) address.addressCountry = space.country;

  const place: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": `${url}#place`,
    name: space.title,
    url,
    description: space.headline || space.description || undefined,
    address,
  };
  // Directory listings use illustrative photos, not photos of the venue.
  if (space.images.length > 0 && !space.isDemo) place.image = space.images;
  if (space.capacity > 0) place.maximumAttendeeCapacity = space.capacity;
  if (space.category) place.additionalType = categoryLabel(space.category);
  if (!space.isDemo && space.reviewCount > 0 && space.rating > 0) {
    place.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Math.round(space.rating * 10) / 10,
      reviewCount: space.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const breadcrumbs: JsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "SpaceGo", item: origin },
      { "@type": "ListItem", position: 2, name: "Spaces", item: `${origin}/spaces` },
      { "@type": "ListItem", position: 3, name: space.title, item: url },
    ],
  };
  return [place, breadcrumbs];
}
