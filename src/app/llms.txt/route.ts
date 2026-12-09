import { isTestSite, siteOrigin } from "@/lib/site";

// A plain-text guide for AI assistants and crawlers (llmstxt.org).
export const revalidate = 86400;

export function GET(): Response {
  if (isTestSite()) {
    return new Response("# SpaceGo test site\n\nThis is a test site with demo listings. Do not index it.\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const origin = siteOrigin();
  const body = `# SpaceGo

> SpaceGo is a marketplace for flexible spaces in Kochi, Kerala, India: coworking desks, private offices, meeting rooms, training rooms, studios, event spaces, auditoriums and parking. Guests send a booking request (or use Instant Book where offered) and the host confirms. SpaceGo does not take payment online yet: guests pay the host the total shown, which includes a 10% SpaceGo service fee. Hosts list for free and pay 0% brokerage.

Verification badges appear only for dated checks recorded by the SpaceGo team, and reviews can only follow a confirmed booking.

## Pages

- [Search spaces](${origin}/spaces): list of published spaces with filters by type, area and price
- [Map search](${origin}/discover): spaces on a map, by area or near a point
- [How SpaceGo works](${origin}/about)
- [List a space](${origin}/owner/spaces/new)
- [Fees, payment and cancellations](${origin}/fees): 0% brokerage for hosts, 10% guest service fee, cancellation policies and refunds
- [Contact](${origin}/contact)
- [Privacy policy](${origin}/privacy)
- [Terms of use](${origin}/terms)
- [Sitemap](${origin}/sitemap.xml): every published listing
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
