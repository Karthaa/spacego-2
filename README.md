<p align="center">
  <img src="src/app/icon.svg" width="72" height="72" alt="SpaceGo logo">
</p>

<h1 align="center">SpaceGo</h1>

<p align="center">
  <strong>Book any space in Kochi, by the hour or the day.</strong><br>
  Desks, offices, meeting rooms, studios, event halls, auditoriums and parking,
  with the full price in rupees before you book.
</p>

<p align="center">
  <a href="https://spacego.kartha.workers.dev"><strong>Open SpaceGo</strong></a>
  ·
  <a href="https://spacego.kartha.workers.dev/ai">Book with AI</a>
  ·
  <a href="https://spacego.kartha.workers.dev/activation">List your space</a>
</p>

<p align="center">
  <img src="docs/screenshots/readme/home.png" alt="SpaceGo home page with the search bar for area, type of space and people" width="900">
</p>

> **Trial in Kochi.** SpaceGo is a working demo running only in Kochi, Kerala,
> while we prove the idea with real venues. Other cities come after Kochi works
> well.

SpaceGo is a marketplace for flexible spaces in Kochi. Guests search by area
or "Near me", compare listings on a map, and request or instantly book. Hosts
list and run their spaces, and an admin reviews every listing before it goes
live. Claude, ChatGPT and other AI assistants can search and price spaces too,
through SpaceGo's MCP server.

| Site | URL | Notes |
|---|---|---|
| Production | https://spacego.kartha.workers.dev | The live site |
| Test site (stage) | https://spacego-stage.kartha.workers.dev | Carries labelled demo listings; not indexed by search engines |

## What we offer

- **For guests:** find a desk, office, meeting room, studio, hall, auditorium
  or parking spot by area or near you, see the full price in rupees, and
  request or instantly book it.
- **For hosts:** list a space for free, set prices by the hour, day or month,
  and accept or decline each request. An admin checks every listing first.
- **For owners of idle space:** ask SpaceGo to help turn an empty floor into a
  bookable workspace (property activation).
- **For AI assistants:** Claude, ChatGPT and other MCP clients can search,
  check times and price a booking, then hand the guest a link to book.

## What we're focusing on now

1. **Bringing Kochi's venues on board.** 64 real venues are listed. Most are
   marked "Not on SpaceGo yet" until their owners join, and guests can ask
   SpaceGo to bring any of them on board.
2. **A premium, calm experience.** A design system with one type scale, a
   small set of purposeful animations, and floor plans instead of stock photos.
3. **Trust.** Admin-checked listings, reviews only from real stays, and no
   invented ratings, availability or photos.

## A look around

| | |
|---|---|
| <img src="docs/screenshots/readme/home-dark.png" alt="Browse by type of space in dark mode, with a floor-plan drawing for each type" width="440"> | <img src="docs/screenshots/readme/spaces.png" alt="The list of spaces with filters for booking length, price and people" width="440"> |
| **Browse by type.** Each type of space has its own floor-plan drawing, in the logo's style. Shown here in dark mode. | **Find a space.** Filter by booking length, price in rupees, people and SpaceGo review. |
| <img src="docs/screenshots/readme/venue.png" alt="A venue page with its capacity, area and how to book" width="440"> | <img src="docs/screenshots/readme/map.png" alt="Spaces near you on a map of Kochi" width="440"> |
| **Venue pages.** Capacity and place up front. Venues not on SpaceGo yet say so, and you can ask SpaceGo to bring them on board. | **Near me.** Spaces within 1 to 25 km of an area or your location, on a map, with approximate points and straight-line distances. |
| <img src="docs/screenshots/readme/ai.png" alt="The Book with AI page" width="440"> | <img src="docs/screenshots/readme/home-phone.png" alt="SpaceGo on a phone" width="200"> |
| **Book with AI.** Ask Claude or ChatGPT for a space; it hands back a link that opens the booking. | **On a phone.** The search stacks, and a tab bar keeps Explore, Near me, Saved and your account in reach. |

## What it does

- **Search** (`/discover`, `/spaces`): by area, by radius, or from the
  visitor's location, which is asked for only when they press "Near me". Maps
  show an approximate point; the street address stays hidden unless the host
  shows it or confirms a booking.
- **Listings** (`/spaces/[id]`): photos, prices by the hour, day or month
  (auditoriums and event spaces by the booking, parking by the vehicle),
  amenities, the checks an admin actually recorded (a badge appears only for
  what was checked), reviews from guests whose confirmed stay has ended, and
  "Report this listing".
- **Bookings:** request or instant book. The database refuses overlapping
  bookings and keeps a history of every status change.
- **Hosts** (`/owner`): listings (each reviewed by an admin before it is
  published), photos and documents, availability, bookings, performance.
- **Guests** (`/dashboard`): bookings, saved spaces, enquiries, profile.
- **Admins** (`/admin`): listing review, verification checks, reports,
  bookings, users, activation requests and demand insights.
- **Book with AI** (`/ai`, MCP server at `/mcp`): Claude, ChatGPT and other
  MCP clients can search listings, check a time against opening hours and
  confirmed bookings, get the exact price, and hand the guest a link that
  opens the booking panel filled in. The tools are read-only and need no
  sign-in; the guest sends the booking on the website. Code in `src/lib/mcp/`;
  check a deployment with `node tooling/mcp-smoke.mjs https://<site>/mcp`.
- **Property activation** (`/activation`): owners of idle space ask SpaceGo to
  help turn it into a bookable workspace, with their fit-out budget in rupees.
- **Indian money everywhere:** prices, totals and budgets show in rupees with
  Indian grouping (₹1,50,000), unless a listing is priced in another currency.

## Design

- **Type:** Bricolage Grotesque for headings, names and prices; Schibsted
  Grotesk for text; Geist Mono for codes.
- **Floor plans, not stock photos:** venues that aren't on SpaceGo yet show a
  floor-plan drawing of their type (`src/components/brand/SpacePlan.tsx`), so
  no borrowed photo passes for the real place.
- **Accessible by default:** every page is checked with axe in light and dark,
  works with a keyboard, and respects reduced motion.

Tokens and components are in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## Tech stack

| | |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4 |
| Backend | Supabase: Postgres with PostGIS, Auth, Storage |
| Maps | MapLibre GL JS with OpenFreeMap tiles (MapTiler optional) |
| Hosting | Cloudflare Workers, through OpenNext |
| CI/CD | GitHub Actions: `ci.yml` (checks) and `orun.yml` (Orun deploys) |
| Tests | Node's test runner, Playwright with axe-core, SQL test scripts |

How the pieces fit together, and where each permission is enforced, is in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

You need Node 22 (see `.nvmrc`) and npm.

```bash
npm ci
npm run dev        # http://localhost:3000
```

With no Supabase settings the app runs in **demo mode**: sample listings kept
in your browser, and no sign-in, so `/dashboard`, `/owner` and `/admin` don't
work. To use a real backend, copy `.env.example` to `.env.local` and fill in
the project URL and publishable key; use the staging project or your own,
never production. Every variable is described in `.env.example`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build, and serving it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output files |
| `npm run test:unit` | Unit tests in `tests/unit/` (Node's built-in runner) |
| `npm run test:e2e` | Playwright smoke, search and accessibility tests against a demo-mode production build. Run `npm run build` first. `PLAYWRIGHT_CHANNEL=chrome` uses an installed Chrome; otherwise run `npx playwright install chromium` once. |
| `npm run build:worker` | The Cloudflare Worker, built the way the deploy pipeline builds it |
| `npm run preview:worker` | Runs that Worker locally |

The database tests in `supabase/tests/` run with `psql` against staging or a
local copy. Each one runs in a transaction that is rolled back, so it leaves
nothing behind. See [supabase/README.md](supabase/README.md).

## Deploys

[Orun](intent.yaml) runs the pipeline in `.github/workflows/orun.yml`:

1. A pull request builds and checks the Worker for each environment. It
   deploys nothing.
2. A merge to `main` deploys the test site, smoke-tests it, then deploys
   production. **Merging is deploying.**

Database migrations are never run by the pipeline. Apply each one by hand in
the Supabase SQL editor, staging first and then production, before the code
that needs it merges; [supabase/README.md](supabase/README.md) has the order.

Per-environment values (site URL, Supabase URL and publishable key) live in
`intent.yaml`. They are public browser values; secrets never go there.

## Project layout

```
src/app/              routes: public pages, auth, /dashboard, /owner, /admin, /api/geocode
src/components/       UI, grouped by area
src/context/          auth and data providers
src/lib/              auth helpers, Supabase clients, data store, geo, pricing, security headers
supabase/migrations/  forward-only database migrations
supabase/tests/       SQL tests
supabase/demo/        demo listings for the test site only
e2e/                  Playwright tests
tests/unit/           unit tests
infra/stack/          Orun compositions for the Worker build and deploy
tooling/              local Supabase stack, SQL bundler, Wrangler config renderer
docs/                 architecture, design system, dated session reports
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): data flow, auth, security layers, environments
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): design tokens and components
- [docs/agents/](docs/agents/README.md): SpaceGo's AI agents, each with one job, a definition of done and a trust stage
- [supabase/README.md](supabase/README.md): backend setup, migrations and their order, auth settings
- [CONTRIBUTING.md](CONTRIBUTING.md): how to make and ship a change
- [SECURITY.md](SECURITY.md): reporting a vulnerability, handling secrets
- [docs/history/](docs/history/README.md): dated reports from earlier work sessions

## License

All rights reserved by the owner. The code is public to read, but there is no
open-source licence, so it may not be reused without permission.

## Who built it

<p align="center">
  <img src="docs/assets/sreehari-s-kartha.png" alt="Photo of SREEHARI S KARTHA, founder of SpaceGo" width="160" height="160">
</p>

<p align="center">
  <strong>SREEHARI S KARTHA</strong><br>
  Founder, designer and builder of SpaceGo · Kochi, Kerala<br>
  <a href="https://github.com/Karthaa">@Karthaa on GitHub</a> ·
  <a href="https://www.linkedin.com/in/sreehariskartha/">LinkedIn</a>
</p>

To list a space, report a problem or work together, use the
[contact page](https://spacego.kartha.workers.dev/contact) on the site.
