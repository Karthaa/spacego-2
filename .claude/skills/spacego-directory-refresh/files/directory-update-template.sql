-- SpaceGo: directory refresh, [YYYY-MM-DD]. Drafted by the directory refresh agent; a person reviews and runs it.
-- Run on the test site (SpaceGo-Staging) first, check the venues there, then production.
-- One transaction: it either all applies or nothing changes. Safe to re-run.
-- Touches only the venues listed in step 2, and keeps them as directory listings (is_demo = true).
--
-- Findings (one line each, with the source opened):
--   [id]: [what changed], source [url]

BEGIN;

-- 1. Act as the directory account, as an admin, for this transaction only.
DO $$
BEGIN
  IF to_regprocedure('public.spacego_is_directory_listing(jsonb)') IS NULL THEN
    RAISE EXCEPTION 'Apply 20261211_spacego_directory_listings.sql first';
  END IF;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-00000000de01';
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000de01', true);
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000de01","role":"authenticated"}', true);
END
$$;

-- 2. The changes. Each row: id, new capacity (NULL keeps it), new status ('published' or 'archived', NULL keeps it),
--    new source (NULL keeps it). Only directory listings owned by the directory account are touched.
WITH changes(id, capacity, status, source) AS (
  VALUES
    ([ 'kochi-…' ], [ capacity or NULL::integer ], [ 'archived' or NULL::text ], [ 'https://…' or NULL::text ])
)
UPDATE public.spacego_spaces s
SET data = s.data
  || CASE WHEN c.capacity IS NOT NULL THEN jsonb_build_object('capacity', c.capacity) ELSE '{}'::jsonb END
  || CASE WHEN c.status IS NOT NULL THEN jsonb_build_object('status', c.status) ELSE '{}'::jsonb END
  || CASE WHEN c.source IS NOT NULL THEN jsonb_build_object(
        'demo_source', c.source,
        'description', regexp_replace(s.data ->> 'description', 'Details from: \S+$', 'Details from: ' || c.source))
     ELSE '{}'::jsonb END
FROM changes c
WHERE s.id = c.id
  AND s.data ->> 'owner_id' = '00000000-0000-4000-8000-00000000de01'
  AND public.spacego_is_directory_listing(s.data);

-- 3. Back to owner, stop acting as it, and check nothing else changed.
DO $$
DECLARE v_role text;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  UPDATE public.profiles SET role = 'owner' WHERE id = '00000000-0000-4000-8000-00000000de01';
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
  SELECT role::text INTO v_role FROM public.profiles WHERE id = '00000000-0000-4000-8000-00000000de01';
  IF v_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Directory account should be back to owner, is %', v_role;
  END IF;
END
$$;

COMMIT;

-- Result: the changed venues as the public sees them.
SELECT id, data ->> 'status' AS status, data ->> 'capacity' AS capacity, data ->> 'demo_source' AS source
FROM public.spacego_spaces
WHERE id IN ([ 'kochi-…' ]);
