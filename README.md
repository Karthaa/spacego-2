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
  <a href="https://spacego.kartha.workers.dev/owner/spaces/new">List your space</a>
  ·
  <a href="https://spacego.kartha.workers.dev/fees">Fees</a>
  ·
  <a href="#founder">Founder</a>
</p>

<p align="center">
  <img src="docs/screenshots/readme/home.png" alt="SpaceGo home page with the search bar for area, type of space and people" width="900">
</p>

> **Trial in Kochi.** SpaceGo is a working demo running only in Kochi, Kerala,
> while we prove the idea with real venues. Other cities come after Kochi works
> well.

SpaceGo is a marketplace for flexible spaces in Kochi. Guests search by area
or "Near me", compare listings on a map, and request or instantly book. Hosts
list and run their spaces for free, with 0% brokerage, and an admin reviews
each host's listing before it goes live. Claude, ChatGPT and other AI
assistants can search and price spaces too, through SpaceGo's MCP server.

| Site | URL | Notes |
|---|---|---|
| Production | https://spacego.kartha.workers.dev | The live site |
| Test site (stage) | https://spacego-stage.kartha.workers.dev | Carries labelled demo listings; not indexed by search engines |

**Contents:**
[What we offer](#what-we-offer) ·
[Fees](#fees-and-payment) ·
[A look around](#a-look-around) ·
[Every feature](#every-feature) ·
[Focus now](#what-were-focusing-on-now) ·
[Design](#design) ·
[Tech stack](#tech-stack) ·
[Run it locally](#run-it-locally) ·
[Deploys](#deploys) ·
[Docs](#documentation) ·
[Founder](#founder)

## What we offer

| Who | What they get |
|---|---|
| **Guests** | Find a desk, office, meeting room, studio, hall, auditorium or parking spot by area or near you, see the full price in rupees, and request or instantly book it. |
| **Hosts** | List a space for free with 0% brokerage, set prices by the hour, day or month, choose a cancellation policy, and accept or decline each request. |
| **Owners of idle space** | Ask SpaceGo to help turn an empty floor into a bookable workspace (property activation). |
| **AI assistants** | Claude, ChatGPT and other MCP clients can search, check times and price a booking, then hand the guest a link to book. |
| **Admins** | Review listings, record checks, handle reports, moderate reviews, manage accounts and roles, and see demand. |

## Fees and payment

| | |
|---|---|
| **₹0 to list** | No joining fee, no monthly fee and no charge for the SpaceGo review. |
| **0% brokerage** | Hosts keep 100% of the price they set. |
| **10% service fee** | Paid by the guest on top of the host's price, and shown before they book. Nothing is charged on declined or cancelled bookings. |

- **Paying today:** SpaceGo takes no payment online yet. The guest pays the
  host the total shown, at the space or as they agree, and SpaceGo sends the
  host a monthly statement of its service fees, due within 15 days.
- **Cancellations:** each listing is Flexible (free up to 24 hours before),
  Moderate (3 days) or Strict (7 days). After that the host may keep half
  (Flexible, Moderate) or all (Strict) of their price. The service fee is
  always refunded, and refunds are due within 7 days.
- **Changes:** hosts get 30 days' notice before fees or payment terms change.

The full terms, with a worked example, are on the
[fees page](https://spacego.kartha.workers.dev/fees). In the code they live in
one place, `src/lib/host-terms.ts`, which the fees page, the add-a-space form,
the booking panel and the MCP server all read.

## A look around

| | |
|:---:|:---:|
| <img src="docs/screenshots/readme/home-dark.png" alt="Browse by type of space in dark mode, with a floor-plan drawing for each type" width="440"> | <img src="docs/screenshots/readme/spaces.png" alt="The list of spaces with filters for booking length, price and people" width="440"> |
| **Browse by type.** Each type of space has its own floor-plan drawing, in the logo's style. Shown here in dark mode. | **Find a space.** Filter by booking length, price in rupees, people and SpaceGo review. |
| <img src="docs/screenshots/readme/venue.png" alt="A venue page with its capacity, area and how to book" width="440"> | <img src="docs/screenshots/readme/map.png" alt="Spaces near you on a map of Kochi" width="440"> |
| **Venue pages.** Capacity and place up front. Venues not on SpaceGo yet say so, and you can ask SpaceGo to bring them on board. | **Near me.** Spaces within 1 to 25 km of an area or your location, on a map, with approximate points and straight-line distances. |
| <img src="docs/screenshots/readme/ai.png" alt="The Book with AI page with the connector address and setup steps" width="440"> | <img src="docs/screenshots/readme/fees.png" alt="The fees page: free to list, 0% brokerage, 10% service fee for guests" width="440"> |
| **Book with AI.** Ask Claude or ChatGPT for a space; it hands back a link that opens the booking. | **Fees.** Free to list, 0% brokerage, and a 10% service fee that guests see before they book. |
| <img src="docs/screenshots/readme/activation.png" alt="The property activation page for owners of idle space" width="440"> | <img src="docs/screenshots/readme/home-phone.png" alt="SpaceGo on a phone" width="200"> |
| **Property activation.** Owners of an idle floor ask SpaceGo to help turn it into a bookable workspace. | **On a phone.** The search stacks, and a tab bar keeps Explore, Near me, Saved and your account in reach. |

## Every feature

### Finding a space

- **Search** (`/spaces`): by area, address or name, by type of space, and
  with filters for booking length, price in rupees, people and SpaceGo review.
- **Near me** (`/discover`): spaces within 1 to 25 km of an area or the
  visitor's location, on a map. Location is asked for only when they press
  "Near me".
- **Kochi's venues:** 64 real venues are listed. Those whose owners haven't
  joined yet are marked "Not on SpaceGo yet", show where their details come
  from, and have an "Ask SpaceGo to bring it on board" button.

### A listing

- **Listing page** (`/spaces/[id]`): photos, capacity, amenities and prices
  by the hour, day or month (auditoriums and event spaces by the booking,
  parking by the vehicle), with the cancellation policy next to the price.
- **Private address:** maps show an approximate point; the street address
  stays hidden unless the host shows it or confirms a booking.
- **Checks, not claims:** a verification badge appears only for a check an
  admin actually recorded, with its date, such as the host's identity, their
  right to let the space, or a tested internet speed.
- **Genuine reviews:** only guests whose confirmed stay has ended can review,
  once per booking, and the host can reply.
- **Report this listing:** guests can flag a listing that looks wrong or
  unsafe; reports go to the admin team.

### Booking

- **Request or Instant Book:** the guest sees the host's price, the 10%
  service fee and the total before sending. The database refuses overlapping
  bookings and keeps a history of every status change.
- **Accounts:** sign up with email and password or with Google, and reset a
  forgotten password.

### For guests (`/dashboard`)

Overview, **Bookings** with each request's status, **Saved spaces**, **Space
requests** (asking SpaceGo to bring a venue on board) and **Profile**.

### For hosts (`/owner`)

- **Overview** and **Properties:** every listing with its review state.
- **Add a space:** details, prices, photos uploaded to storage, a map pin,
  the cancellation policy, private verification documents, and an "I agree"
  tick for the fees and terms. Each host listing is reviewed by an admin
  before it is published.
- **Booking requests** to accept or decline, **Availability**, **Property
  activation**, **Performance** and **Settings**.

### For admins (`/admin`)

- **Overview:** activation requests and recent bookings at a glance.
- **Users:** every account, with search, a role filter, and role changes
  (guest, host or admin). The database lets only an admin grant the admin
  role.
- **Listings:** approve, ask for changes or reject, record dated checks, and
  resolve reports or suspend a listing.
- **Add a space:** admins can add a space themselves, and it goes live
  straight away.
- **Reviews:** hide a review, with a reason, or show it again.
- **Bookings, Activations, Demand** (most searched places and types,
  searches with no results, space requests) and **Settings**.

### Book with AI (`/ai`, MCP server at `/mcp`)

Claude, ChatGPT and other MCP clients can search listings, check a time
against opening hours and confirmed bookings, get the exact price with the
service fee, and hand the guest a link that opens the booking panel filled
in. The tools are read-only and need no sign-in; the guest sends the booking
on the website. Code is in `src/lib/mcp/`; check a deployment with
`node tooling/mcp-smoke.mjs https://<site>/mcp`.

### Everywhere

- **Indian money:** prices, totals and budgets show in rupees with Indian
  grouping (₹1,50,000), unless a listing is priced in another currency.
- **Light and dark mode**, a phone layout with a tab bar, and pages for
  [About](https://spacego.kartha.workers.dev/about),
  [Contact](https://spacego.kartha.workers.dev/contact),
  [Terms](https://spacego.kartha.workers.dev/terms) and
  [Privacy](https://spacego.kartha.workers.dev/privacy).

## What we're focusing on now

1. **Bringing Kochi's venues on board.** Most of the 64 listed venues are
   "Not on SpaceGo yet" until their owners join, and guests can ask SpaceGo to
   bring any of them on board.
2. **A premium, calm experience.** A design system with one type scale, a
   small set of purposeful animations, and floor plans instead of stock photos.
3. **Trust.** Admin-checked listings, reviews only from real stays, clear fees,
   and no invented ratings, availability or photos.
4. **Online payment.** Today guests pay at the space; paying on SpaceGo comes
   later, with at least 30 days' notice to hosts.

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
| AI | MCP server at `/mcp` for Claude, ChatGPT and other assistants |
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
src/app/              routes: public pages, auth, /dashboard, /owner, /admin, /ai, /mcp, /api/geocode
src/components/       UI, grouped by area
src/context/          auth and data providers
src/lib/              auth helpers, Supabase clients, data store, geo, pricing, fees, MCP tools, security headers
supabase/migrations/  forward-only database migrations
supabase/tests/       SQL tests
supabase/demo/        demo listings for the test site only
e2e/                  Playwright tests
tests/unit/           unit tests
infra/stack/          Orun compositions for the Worker build and deploy
tooling/              local Supabase stack, SQL bundler, Wrangler config renderer, MCP smoke test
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

## Founder

<p align="center">
  <img src="docs/assets/sreehari-s-kartha.png" alt="Photo of SREEHARI S KARTHA, founder of SpaceGo" width="120" height="120">
</p>

<p align="center">
  <strong>SREEHARI S KARTHA</strong><br>
  Founder, product and engineering · Kerala, India<br>
  B.Tech Computer Science (AI and ML)
</p>

<p align="center">
  <a href="https://sreehariskartha.vercel.app"><img src="https://img.shields.io/badge/Portfolio-sreehariskartha.vercel.app-10291D?style=flat-square" alt="Portfolio: sreehariskartha.vercel.app"></a>
  <a href="https://www.linkedin.com/in/sreehariskartha/"><img src="https://img.shields.io/badge/LinkedIn-sreehariskartha-0A66C2?style=flat-square" alt="LinkedIn: sreehariskartha"></a>
  <a href="https://github.com/Karthaa"><img src="https://img.shields.io/badge/GitHub-Karthaa-181717?style=flat-square&logo=github" alt="GitHub: Karthaa"></a>
</p>

<p align="center">
  If you run an organisation and want to try SpaceGo, or want to help build it,
  reach out on <a href="https://www.linkedin.com/in/sreehariskartha/">LinkedIn</a>
  or through the <a href="https://spacego.kartha.workers.dev/contact">contact page</a>.
</p>

## License

All rights reserved by the owner. The code is public to read, but there is no
open-source licence, so it may not be reused without permission.
