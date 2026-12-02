-- SpaceGo: the public busy-slot calendar (20261209_spacego_space_busy_slots.sql).
-- Safe to run on STAGING: one transaction, rolled back at the end.
--   psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/space_busy_slots_test.sql
-- Success prints "space busy slots: all checks passed".

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-0000000f9001', 'bs-admin@example.invalid', '{"role":"owner","full_name":"Slots Admin"}'),
  ('00000000-0000-4000-8000-0000000f9002', 'bs-host@example.invalid', '{"role":"owner","full_name":"Slots Host"}'),
  ('00000000-0000-4000-8000-0000000f9003', 'bs-guest@example.invalid', '{"role":"seeker","full_name":"Slots Guest"}');
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true); END $$;
UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-0000000f9001';
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '', true); END $$;

-- One published space (inserted by the admin, so it is approved) and one draft.
DO $$ BEGIN PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000f9001', true); END $$;
INSERT INTO public.spacego_spaces (id, data)
SELECT t.id, jsonb_build_object(
  'id', t.id, 'owner_id', '00000000-0000-4000-8000-0000000f9002',
  'title', 'Slots ' || t.id, 'slug', t.id, 'category', 'meeting_room',
  'status', t.status, 'instant_book', true, 'capacity', 10, 'square_feet', 300,
  'pricing', jsonb_build_object('hourly', 500, 'currency', 'INR'),
  'location', jsonb_build_object('city', 'Kochi', 'address', '1 Test Road', 'country', 'India',
    'coordinates', jsonb_build_object('lat', 9.97, 'lng', 76.29)))
FROM (VALUES ('zz-bs-live', 'published'), ('zz-bs-draft', 'draft')) AS t(id, status);

-- Bookings, written directly so the statuses are exactly what is tested.
INSERT INTO public.spacego_bookings (id, data)
SELECT b.id, jsonb_build_object(
  'id', b.id, 'space_id', b.space, 'user_id', '00000000-0000-4000-8000-0000000f9003',
  'owner_id', '00000000-0000-4000-8000-0000000f9002', 'user_email', 'bs-guest@example.invalid',
  'start_date', to_jsonb(date_trunc('hour', now()) + b.starts),
  'end_date', to_jsonb(date_trunc('hour', now()) + b.starts + interval '2 hours'),
  'duration_type', 'hourly', 'duration_units', 2, 'seats', 1, 'total_price', 1100,
  'currency', 'INR', 'status', b.status)
FROM (VALUES
  ('ZZ-BS-1', 'zz-bs-live', interval '10 days', 'approved'),
  ('ZZ-BS-2', 'zz-bs-live', interval '11 days', 'completed'),
  ('ZZ-BS-3', 'zz-bs-live', interval '12 days', 'pending'),
  ('ZZ-BS-4', 'zz-bs-live', interval '13 days', 'cancelled'),
  ('ZZ-BS-5', 'zz-bs-live', interval '90 days', 'approved'),
  ('ZZ-BS-6', 'zz-bs-draft', interval '10 days', 'approved')
) AS b(id, space, starts, status);
DO $$ BEGIN PERFORM set_config('request.jwt.claim.sub', '', true); END $$;

SET LOCAL ROLE anon;
DO $checks$
DECLARE
  t0 timestamptz := date_trunc('hour', now());
  n integer;
  failed boolean;
BEGIN
  -- Approved and completed bookings hold the space; pending and cancelled don't.
  SELECT count(*) INTO n FROM public.spacego_space_busy_slots('zz-bs-live', t0, t0 + interval '30 days');
  IF n <> 2 THEN RAISE EXCEPTION 'expected 2 busy slots in 30 days, got %', n; END IF;

  -- Only slots overlapping the window come back.
  SELECT count(*) INTO n FROM public.spacego_space_busy_slots('zz-bs-live', t0 + interval '10 days 1 hour', t0 + interval '10 days 90 minutes');
  IF n <> 1 THEN RAISE EXCEPTION 'expected the overlapping slot, got %', n; END IF;
  SELECT count(*) INTO n FROM public.spacego_space_busy_slots('zz-bs-live', t0 + interval '10 days 2 hours', t0 + interval '10 days 3 hours');
  IF n <> 0 THEN RAISE EXCEPTION 'a slot that ends at the window start must not count, got %', n; END IF;

  -- A draft (unpublished) space shows nothing; an unknown id shows nothing.
  SELECT count(*) INTO n FROM public.spacego_space_busy_slots('zz-bs-draft', t0, t0 + interval '30 days');
  IF n <> 0 THEN RAISE EXCEPTION 'draft space leaked % slots', n; END IF;
  SELECT count(*) INTO n FROM public.spacego_space_busy_slots('zz-bs-nope', t0, t0 + interval '30 days');
  IF n <> 0 THEN RAISE EXCEPTION 'unknown space returned % slots', n; END IF;

  -- Windows over 100 days and reversed windows are refused.
  failed := false;
  BEGIN
    PERFORM * FROM public.spacego_space_busy_slots('zz-bs-live', t0, t0 + interval '101 days');
  EXCEPTION WHEN invalid_parameter_value THEN failed := true;
  END;
  IF NOT failed THEN RAISE EXCEPTION 'a 101-day window was allowed'; END IF;
  failed := false;
  BEGIN
    PERFORM * FROM public.spacego_space_busy_slots('zz-bs-live', t0 + interval '1 day', t0);
  EXCEPTION WHEN invalid_parameter_value THEN failed := true;
  END;
  IF NOT failed THEN RAISE EXCEPTION 'a reversed window was allowed'; END IF;

  -- Signed-out callers still can't read bookings directly.
  failed := false;
  BEGIN
    SELECT count(*) INTO n FROM public.spacego_bookings;
    IF n <> 0 THEN RAISE EXCEPTION 'anon can read % bookings', n; END IF;
  EXCEPTION WHEN insufficient_privilege THEN failed := true;
  END;
  IF NOT failed THEN RAISE NOTICE 'anon reads no bookings (RLS)'; END IF;
END
$checks$;

-- Only start and end come back: no guest, price or status columns.
DO $cols$
DECLARE cols text;
BEGIN
  SELECT string_agg(a, ',' ORDER BY a) INTO cols
  FROM unnest((SELECT proargnames FROM pg_proc WHERE proname = 'spacego_space_busy_slots')) AS a
  WHERE a NOT LIKE 'p\_%';
  IF cols <> 'end_at,start_at' THEN RAISE EXCEPTION 'unexpected output columns: %', cols; END IF;
END
$cols$;

RESET ROLE;
DO $$ BEGIN RAISE NOTICE 'space busy slots: all checks passed'; END $$;
ROLLBACK;
