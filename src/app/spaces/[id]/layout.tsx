import type { Metadata } from "next";
import { loadPublicSpace } from "@/lib/data/public-spaces";
import { jsonLdString, spaceJsonLd } from "@/lib/seo/jsonld";
import { siteOrigin } from "@/lib/site";

type Params = Promise<{ id: string }>;

const DESCRIPTION_LIMIT = 160;

function clip(value: string, limit: number): string {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  try {
    const { id } = await params;
    const key = decodeURIComponent(id);
    const space = await loadPublicSpace(key);

    if (!space) {
      return {
        title: "Workspace",
        description: "View workspace details, pricing and availability on SpaceGo.",
      };
    }

    const description = clip(
      space.headline || space.description || `Book ${space.title} on SpaceGo.`,
      DESCRIPTION_LIMIT
    );
    const shareTitle = space.city ? `${space.title}, ${space.city}` : space.title;
    const path = `/spaces/${encodeURIComponent(space.id || key)}`;
    // Fall back to the site-wide generated share image when the space has none.
    const images = space.image
      ? [{ url: space.image, alt: space.title }]
      : [{ url: "/opengraph-image", width: 1200, height: 630, alt: "SpaceGo" }];

    return {
      title: space.title,
      description,
      alternates: { canonical: path },
      // Directory listings are real venues that haven't joined SpaceGo: keep them out of search results.
      ...(space.isDemo ? { robots: { index: false, follow: true } } : {}),
      openGraph: {
        type: "website",
        siteName: "SpaceGo",
        url: path,
        title: `${shareTitle} · SpaceGo`,
        description,
        images,
      },
      twitter: {
        card: "summary_large_image",
        title: `${shareTitle} · SpaceGo`,
        description,
        images,
      },
    };
  } catch {
    return { title: "Workspace" };
  }
}

export default async function SpaceDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  let structuredData: string | null = null;
  try {
    const { id } = await params;
    const space = await loadPublicSpace(decodeURIComponent(id));
    if (space) structuredData = jsonLdString(spaceJsonLd(space, siteOrigin()));
  } catch {
    structuredData = null;
  }
  return (
    <>
      {structuredData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      )}
      {children}
    </>
  );
}
