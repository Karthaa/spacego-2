-- SpaceGo: cancellation policy in the public read model (20261210).
-- Safe to run on STAGING: one transaction, rolled back at the end.
--   psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/cancellation_policy_test.sql
-- Or paste it into the Supabase SQL editor. Success prints
-- "cancellation policy: all checks passed".

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-0000000fc001', 'cp-admin@example.invalid', '{"role":"owner","full_name":"Cancellation Admin"}'),
  ('00000000-0000-4000-8000-0000000fc002', 'cp-host@example.invalid', '{"role":"owner","full_name":"Cancellation Host"}');
-- Some projects have a trigger that only lets service_role or an admin grant
-- the admin role. Act as service_role for this fixture only (transaction-local).
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true); END $$;
UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-0000000fc001';
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '', true); END $$;

DO $$ BEGIN PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000fc001', true); END $$;
INSERT INTO public.spacego_spaces (id, data)
SELECT v.id, jsonb_build_object(
    'id', v.id, 'owner_id', '00000000-0000-4000-8000-0000000fc002',
    'title', 'Cancellation ' || v.id, 'slug', v.id, 'category', 'meeting_room', 'status', 'published',
    'capacity', 8, 'square_feet', 300, 'pricing', jsonb_build_object('hourly', 500, 'currency', 'INR'),
    'location', jsonb_build_object('city', 'Kochi', 'address', '1 Test Road', 'country', 'India',
      'coordinates', jsonb_build_object('lat', 9.99, 'lng', 76.30)))
  || CASE WHEN v.policy IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('cancellation_policy', v.policy) END
FROM (VALUES
  ('zz-cp-strict', 'strict'),
  ('zz-cp-bogus', '<script>'),
  ('zz-cp-none', NULL)
) AS v(id, policy);

SET LOCAL ROLE anon;
DO $anon_checks$
DECLARE
  v_policy jsonb;
BEGIN
  SELECT data -> 'cancellation_policy' INTO v_policy FROM public.spacego_public_spaces WHERE id = 'zz-cp-strict';
  IF v_policy IS DISTINCT FROM '"strict"'::jsonb THEN
    RAISE EXCEPTION 'strict policy should be public as "strict", got %', v_policy;
  END IF;

  SELECT data -> 'cancellation_policy' INTO v_policy FROM public.spacego_public_spaces WHERE id = 'zz-cp-bogus';
  IF v_policy IS DISTINCT FROM 'null'::jsonb THEN
    RAISE EXCEPTION 'an unknown policy value should be null in the public view, got %', v_policy;
  END IF;

  SELECT data -> 'cancellation_policy' INTO v_policy FROM public.spacego_public_spaces WHERE id = 'zz-cp-none';
  IF v_policy IS DISTINCT FROM 'null'::jsonb THEN
    RAISE EXCEPTION 'a listing without a policy should show null, got %', v_policy;
  END IF;
END
$anon_checks$;
RESET ROLE;

DO $$ BEGIN RAISE NOTICE 'cancellation policy: all checks passed'; END $$;

ROLLBACK;
