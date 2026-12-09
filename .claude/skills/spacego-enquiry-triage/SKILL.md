---
name: spacego-enquiry-triage
description: Sort new "Ask SpaceGo" requests on the admin page and draft replies and venue outreach. Drafts only. Use when asked to triage, sort or answer SpaceGo requests.
---

# Enquiry triage

**Purpose:** every new request someone sends with "Ask SpaceGo" gets a bucket, real matches and a reply draft, so a person can answer it in a minute.

**When to use this:** each weekday morning, or whenever someone asks to triage, sort or answer SpaceGo requests. Trust stage 1: drafts only (see `docs/agents/enquiry-triage.md`).

## Inputs

| Input | Where it comes from |
| --- | --- |
| New requests (location, type, seats, start date, budget, notes) | `/admin/demand` on the live site, signed in as an admin. Status **New** only. |
| Bookable listings | `/spaces` on the live site, or the SpaceGo MCP `search_spaces` tool |
| "Not on SpaceGo yet" venues and their sources | `/spaces` (badge "Not on SpaceGo yet"), or `supabase/directory/kochi_directory_listings.sql` |
| Reply and outreach wording | `files/reply-template.md`, `files/venue-outreach-template.md` |

## Steps

1. Open `/admin/demand`. If it isn't signed in, ask a person to sign in. Never type a password.
2. List every request with status **New**. Leave Contacted and Fulfilled ones alone.
3. For each request, search by area and type. Check each candidate's capacity against seats, and its prices against the budget.
4. Pick a bucket using the decisions below.
5. Fill `files/reply-template.md` for the person. For "need a venue on board", also fill `files/venue-outreach-template.md` for the best-matching venue.
6. Run the definition-of-done checks, and report one section per request.

## Decisions

- If a bookable listing matches type, area (within about 5 km) and capacity, the bucket is **can match now**. Link up to three, closest first.
- If only "Not on SpaceGo yet" venues match, the bucket is **need a venue on board**. Name up to three, each with its source.
- If location or type is missing, or seats is 0, the bucket is **need more information**. The reply asks only for what's missing.
- If the budget is below every matching listing's price, keep the bucket, and say in the reply that the matches cost more than the budget, with their prices.
- If a request looks like spam or abuse (links, no real need), don't draft a reply. Flag it for a person.
- If the same email sent the same request twice, triage it once and note the duplicate.

## Definition of done

Run every check before reporting. Give one line per check: **Pass**, **Fail** or **Unverified**, with the evidence.

1. Every request with status New on `/admin/demand` appears in the report. Evidence: the count on the page equals the count in the report.
2. Every suggested space is the requested type. Evidence: the category shown on its page.
3. Every suggested space has capacity at least equal to seats, or no capacity published (say so). Evidence: the capacity on its page.
4. Every link opens a live SpaceGo page. Evidence: the page title.
5. No reply promises a price, date or availability that its page doesn't show. Evidence: the quoted figure next to its source.
6. "Not on SpaceGo yet" venues are never described as bookable. Evidence: the badge on the page.
7. No contact details (name, email, phone) appear in an outreach draft, a URL or anything public. Evidence: the outreach text.
8. Nothing was sent and no status was changed. Evidence: request statuses on `/admin/demand` are unchanged.

If a check fails, fix it and run the checks again. **If more than two checks fail on the first pass, stop** and report which step caused it, without drafts.

## Edge cases

- The admin page shows no requests: report "No new requests" with the time checked. That is a valid result.
- A request names an area outside Kochi: bucket it as need more information, and the reply says SpaceGo is Kochi-only for now.
- The site or the database is down: stop and report it. Don't guess from memory.

## Test runs

- **Routine:** "Kakkanad, coworking, 4 seats, next Monday". Expect **can match now** if a bookable coworking listing exists there. Otherwise expect **need a venue on board**, naming Kakkanad coworking venues from the directory with sources.
- **Should stop:** "Dubai, auditorium, 0 seats". Expect **need more information**, a reply that asks for seats and says SpaceGo is Kochi-only, and no outreach draft.
