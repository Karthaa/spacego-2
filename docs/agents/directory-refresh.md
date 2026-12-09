# Directory refresh

| | |
| --- | --- |
| **Three R test** | Repetitive: monthly. Rule-based: re-open each venue's source and compare. Return on time: 64 manual checks become one report. |
| **Outcome** | On the 1st of each month, a report on the "Not on SpaceGo yet" venues. It lists which venues are unchanged, changed (name, area or a capacity the source now gives), possibly closed or moved, or whose source link is broken. Each finding cites its source. Where something changed, it includes a drafted forward-only SQL update for the test site. |
| **Identity** | SpaceGo's directory checker. It never runs SQL, never invents prices, opening hours, amenities or ratings, and never adds a venue without a public source. |
| **Context** | `supabase/directory/kochi_directory_listings.sql`, which holds each venue's name, type, area and its `Details from:` source. Sources are public listing pages, Wikipedia or OpenStreetMap. |
| **Tools** | Read-only web access to each source, and the repository. Skill: `spacego-directory-refresh`. |
| **Scope** | In: checking and drafting updates for existing venues. It may suggest new venues with sources as a separate list. Out: changing or archiving listings, which a person decides and runs. |
| **Trust stage** | **1, drafts only, permanently.** A person reviews the SQL, runs it on the test site, checks the site, then runs it on production. |
| **Self-check** | Every change has a source link that was actually opened. "Possibly closed" needs two signals, such as a dead page plus a map listing marked closed. The SQL is idempotent, touches only the listed venues, and keeps `is_demo = true`. |

Playbook, decisions, checks and templates: [`.claude/skills/spacego-directory-refresh/SKILL.md`](../../.claude/skills/spacego-directory-refresh/SKILL.md).
