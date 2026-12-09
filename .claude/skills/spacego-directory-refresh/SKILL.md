---
name: spacego-directory-refresh
description: Re-check SpaceGo's "Not on SpaceGo yet" venues against their public sources and draft a forward-only SQL update. Use for the monthly directory refresh.
---

# Directory refresh

**Purpose:** keep the "Not on SpaceGo yet" venues true. Every fact the site shows about them has to match a public source.

**When to use this:** on the 1st of each month, or when someone reports a venue has changed or closed. Trust stage 1, permanently: you draft, and a person runs the SQL (see `docs/agents/directory-refresh.md`).

## Inputs

| Input | Where it comes from |
| --- | --- |
| The venues: id, name, type, area, capacity, source | `supabase/directory/kochi_directory_listings.sql` on `main`, the `VALUES` list in step 4 |
| What the public sees now | `https://spacego.kartha.workers.dev/spaces/<id>` |
| Each venue's source | The last column of its row (`Details from:` on the page) |
| The SQL shape | `files/directory-update-template.sql` |

## Steps

1. Read the venue list from the SQL file. Note each id and its source.
2. Open each source. Use the built-in browser when the sandbox can't reach a site.
3. Compare name, area, whether the venue still operates, and any capacity the source states.
4. Sort each venue using the decisions below.
5. For every change, fill `files/directory-update-template.sql`. Put one findings line per venue at the top, and one `VALUES` row per venue.
6. Run the SQL on a local copy or a throwaway database if one is available. Then run the definition-of-done checks.
7. Report the findings table and the SQL file with its sha256. A person runs it on SpaceGo-Staging, checks the test site, then runs it on production.

## Decisions

- If the source matches what the site shows, the venue is **unchanged**. It goes in the report, not in the SQL.
- If the source now states a capacity and the site has none or a different one, the venue is **changed**: set capacity.
- If the source page is gone but an official replacement exists, the venue is **changed**: set source to the replacement.
- If the source page is gone and nothing replaces it, the venue is **source link broken**. Don't change it, and flag it for a person.
- If two signals say the venue closed (for example a dead page plus a map listing marked "permanently closed"), it is **possibly closed**: set status to `archived`. One signal alone means flag it only.
- If a venue has joined SpaceGo as a real host, archive the directory listing only after the host's own listing is published.
- If the name or area changed, flag it for a person. The SQL template doesn't rename venues, because the title feeds the description and photo captions.
- Never add prices, opening hours, amenities, ratings or reviews, whatever a source says. Directory listings carry none.

## Definition of done

Give one line per check: **Pass**, **Fail** or **Unverified**, with the evidence.

1. Every venue in the SQL file appears in the report. Evidence: both counts.
2. Every change cites a source that was actually opened today. Evidence: the URL and what it says.
3. Every capacity in the SQL is stated by its source. Evidence: a quote of under 15 words.
4. Every archive has two independent signals. Evidence: both links.
5. The SQL touches only the venues in its `VALUES` list, and only directory listings. Evidence: the `WHERE` clause, and the result query showing just those ids.
6. The SQL is one transaction and safe to re-run. Evidence: a second run on the same database changes nothing.
7. The directory account is back to `owner` afterwards. Evidence: the step 3 check passed.
8. No SQL was run on staging or production by the agent. Evidence: the report says who should run it and where.

If a check fails, fix it and run the checks again. **If more than two checks fail on the first pass, stop** and report which step caused it, without SQL.

## Edge cases

- A source blocks automated reading: mark the venue **Unverified**, never "unchanged".
- Wikipedia changes a number without a citation: treat it as unverified, and keep the old value.
- Two venues turn out to be the same place: flag it for a person rather than archiving one.

## Test runs

- **Routine:** a coworking source now states "25 seats" where the site shows none. Expect one changed row with capacity 25 and its source. On a local database built from the migrations and the directory SQL, the result query lists only that id, and a re-run changes nothing.
- **Should stop:** a source page returns 404 and nothing else says the venue closed. Expect **source link broken**, no SQL row for it, and a flag for a person.
