import type { MetadataRoute } from "next";
import { isTestSite, siteOrigin } from "@/lib/site";
import { listPublicSpacesForSitemap } from "@/lib/data/public-spaces";

type Entry = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
};

// Public, indexable routes only. Signed-in areas and auth callbacks are
// excluded here and disallowed in robots.ts.
const PUBLIC_ROUTES: Entry[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/discover", changeFrequency: "daily", priority: 0.9 },
  { path: "/spaces", changeFrequency: "daily", priority: 0.9 },
  { path: "/ai", changeFrequency: "monthly", priority: 0.7 },
  { path: "/activation", changeFrequency: "monthly", priority: 0.7 },
  { path: "/activation/track", changeFrequency: "monthly", priority: 0.4 },
  { path: "/auth/login", changeFrequency: "yearly", priority: 0.3 },
  { path: "/auth/register", changeFrequency: "yearly", priority: 0.5 },
  { path: "/fees", changeFrequency: "monthly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.4 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

// Regenerate at most hourly, so new approved listings appear without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The test site carries demo listings and is not indexed.
  if (isTestSite()) return [];
  const origin = siteOrigin();
  const lastModified = new Date();
  const pages: MetadataRoute.Sitemap = PUBLIC_ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: path === "/" ? origin : `${origin}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
  // Every published, non-demo listing. A failed read leaves only the pages above.
  const spaces = await listPublicSpacesForSitemap();
  const listings: MetadataRoute.Sitemap = spaces.map(({ id, createdAt }) => {
    const created = createdAt ? new Date(createdAt) : null;
    return {
      url: `${origin}/spaces/${encodeURIComponent(id)}`,
      ...(created && !Number.isNaN(created.getTime()) ? { lastModified: created } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    };
  });
  return [...pages, ...listings];
}
