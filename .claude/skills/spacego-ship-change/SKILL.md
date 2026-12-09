---
name: spacego-ship-change
description: Take a SpaceGo change from branch to verified on the live site, including database migrations run staging first. Use for any SpaceGo code, content or database change.
---

# Ship a SpaceGo change

**Purpose:** every change reaches the live site tested, reviewed, and checked on the test site first, without breaking bookings, security or data.

**When to use this:** any change to the SpaceGo repository: code, content, directory data or a database migration. `CONTRIBUTING.md` has the full rules. This is the order to do them in.

## Inputs

| Input | Where it comes from |
| --- | --- |
| What to change and why | The owner's request |
| The code | `main` of github.com/Karthaa/spacego-2 |
| Rules | `CONTRIBUTING.md`, `SECURITY.md`, `supabase/README.md`, `AGENTS.md` (this Next.js version differs from older ones) |
| Test site and live site | https://spacego-stage.kartha.workers.dev and https://spacego.kartha.workers.dev |
| Release report | `files/release-report-template.md` |

## Steps

1. Branch from the latest `main`: `feat/…`, `fix/…` or `chore/…`. One purpose per branch.
2. Make the change. Add or update tests: `tests/unit/` for logic, `e2e/` for pages, `supabase/tests/` for database rules.
3. For a database change, add a new forward-only file in `supabase/migrations/` with the next date prefix, and its row in `supabase/README.md`.
4. Run what CI runs: `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run build`, then `npm run test:e2e`. Run SQL tests on a local database built from all migrations.
5. Push and open a pull request with the template's sections filled in.
6. Wait for CI and Orun's verify checks to go green.
7. If there is SQL, give the owner the exact file and its sha256 for SpaceGo-Staging first. The owner presses Run. Then check the test site.
8. Merge only when the owner says to. Merging deploys the test site, then production.
9. If there is SQL for production, the owner runs it after staging is verified, and before or right after the merge, as the code requires.
10. Check the live site, then fill in `files/release-report-template.md` for the owner.

## Decisions

- If the change needs a migration that the code depends on, apply it to staging and production **before** merging.
- If a migration only adds something the old code ignores, it can go after the merge.
- If CI fails, fix the cause and push again. Never skip, disable or quarantine a test, and never weaken a security check.
- If a check fails only on the deploy step, read its log before re-running anything.
- If the change touches row-level security, auth, payments or bookings, add a test that would fail without the change, and say so in the pull request.
- If anything would delete data or can't be undone, stop and get the owner's explicit yes first.

## Definition of done

Give one line per check: **Pass**, **Fail** or **Unverified**, with the evidence.

1. Lint, typecheck, unit tests, build and e2e pass locally. Evidence: the pass counts.
2. Every new database rule has a SQL test that passes on a local database. Evidence: the test output.
3. The pull request's CI and verify checks are green. Evidence: the check names and conclusions.
4. No secrets or personal data are in the diff. Evidence: gitleaks passed in CI, and the diff was read.
5. Any SQL was run by the owner on staging before production. Evidence: the owner's confirmation and the test-site check.
6. The merge was approved by the owner. Evidence: their message.
7. Both deploys succeeded. Evidence: the stage and prod deploy checks on the merge commit.
8. The live site shows the change working. Evidence: the page checked and what it showed.

If a check fails, fix it and run the checks again. **If more than two checks fail on the first pass, stop** and report which step caused it.

## Edge cases

- `main` moved while the pull request was open: rebase or merge `main`, and run the tests again.
- The test site works but the live site doesn't: compare the database state first (was the production SQL run?) before touching code.
- A dependency update is needed: say why, and don't bundle it with unrelated work.

## Test runs

- **Routine:** a copy change on the home page. Expect green local tests, a pull request with green checks, a merge on the owner's word, and the new copy visible on both sites.
- **Should stop:** a change whose code reads a column that a migration not yet run on production adds. Expect the merge held until the owner has run the migration on staging and production.
