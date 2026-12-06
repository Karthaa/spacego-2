-- SpaceGo: "Not on SpaceGo yet" directory listings (20261211).
-- Safe to run on STAGING: one transaction, rolled back at the end.
--   psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/directory_listings_test.sql
-- Success prints "directory listings: all checks passed".

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-0000000fd001', 'dl-admin@example.invalid', '{"role":"owner","full_name":"Directory Admin"}'),
  ('00000000-0000-4000-8000-0000000fd002', 'dl-host@example.invalid', '{"role":"owner","full_name":"Directory Host"}'),
  ('00000000-0000-4000-8000-0000000fd003', 'dl-guest@example.invalid', '{"role":"seeker","full_name":"Directory Guest"}');
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true); END $$;
UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-0000000fd001';
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '', true); END $$;

CREATE FUNCTION pg_temp.act_as(p_uid text) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claim.sub', p_uid, true);
$$;

CREATE FUNCTION pg_temp.listing(p_id text, p_owner text, p_demo boolean, p_pricing jsonb, p_capacity integer)
RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'id', p_id, 'owner_id', p_owner, 'title', 'Directory test ' || p_id, 'slug', p_id,
    'category', 'auditorium', 'status', 'published', 'is_demo', p_demo,
    'capacity', p_capacity, 'pricing', p_pricing,
    'location', jsonb_build_object('city', 'Kochi', 'address', 'Kaloor', 'country', 'India',
      'coordinates', jsonb_build_object('lat', 9.99, 'lng', 76.29))));
$$;

-- An admin can add a directory listing with no prices, capacity or size.
DO $$ BEGIN PERFORM pg_temp.act_as('00000000-0000-4000-8000-0000000fd001'); END $$;
INSERT INTO public.spacego_spaces (id, data) VALUES
  ('zz-dl-venue', pg_temp.listing('zz-dl-venue', '00000000-0000-4000-8000-0000000fd002', true,
                                  '{"currency": "INR"}'::jsonb, NULL));

DO $admin_checks$
DECLARE
  v_failed boolean;
BEGIN
  -- A regular listing still needs a price, even from an admin.
  v_failed := false;
  BEGIN
    INSERT INTO public.spacego_spaces (id, data) VALUES
      ('zz-dl-noprice', pg_temp.listing('zz-dl-noprice', '00000000-0000-4000-8000-0000000fd002', false,
                                        '{"currency": "INR"}'::jsonb, 100) || '{"square_feet": 100}'::jsonb);
  EXCEPTION WHEN check_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'a regular listing without a price should be refused';
  END IF;

  -- A directory listing's values are still checked when given.
  v_failed := false;
  BEGIN
    INSERT INTO public.spacego_spaces (id, data) VALUES
      ('zz-dl-badcap', pg_temp.listing('zz-dl-badcap', '00000000-0000-4000-8000-0000000fd002', true,
                                       '{"currency": "INR"}'::jsonb, 0));
  EXCEPTION WHEN check_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'a directory listing with capacity 0 should be refused';
  END IF;
END
$admin_checks$;

-- A host can't add a directory listing, or turn their own listing into one.
SET LOCAL ROLE authenticated;
DO $host_checks$
DECLARE
  v_failed boolean;
BEGIN
  PERFORM pg_temp.act_as('00000000-0000-4000-8000-0000000fd002');

  v_failed := false;
  BEGIN
    INSERT INTO public.spacego_spaces (id, data) VALUES
      ('zz-dl-host', pg_temp.listing('zz-dl-host', '00000000-0000-4000-8000-0000000fd002', true,
                                     '{"currency": "INR"}'::jsonb, NULL) || '{"status": "draft"}'::jsonb);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'a host should not be able to add a directory listing';
  END IF;

  INSERT INTO public.spacego_spaces (id, data) VALUES
    ('zz-dl-own', pg_temp.listing('zz-dl-own', '00000000-0000-4000-8000-0000000fd002', false,
                                  '{"daily": 5000, "currency": "INR"}'::jsonb, 100)
                  || '{"status": "draft", "square_feet": 1000}'::jsonb);

  v_failed := false;
  BEGIN
    UPDATE public.spacego_spaces SET data = data || '{"is_demo": true}'::jsonb WHERE id = 'zz-dl-own';
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'a host should not be able to turn a listing into a directory listing';
  END IF;
END
$host_checks$;
RESET ROLE;

-- Visitors see it, with no prices.
SET LOCAL ROLE anon;
DO $anon_checks$
DECLARE
  v_data jsonb;
BEGIN
  SELECT data INTO v_data FROM public.spacego_public_spaces WHERE id = 'zz-dl-venue';
  IF v_data IS NULL THEN
    RAISE EXCEPTION 'the directory listing should be public';
  END IF;
  IF v_data -> 'is_demo' IS DISTINCT FROM 'true'::jsonb
     OR v_data -> 'pricing' ->> 'daily' IS NOT NULL
     OR v_data -> 'pricing' ->> 'hourly' IS NOT NULL THEN
    RAISE EXCEPTION 'the directory listing should be public with no prices: %', v_data;
  END IF;
END
$anon_checks$;
RESET ROLE;

-- Nobody can book it.
SET LOCAL ROLE authenticated;
DO $guest_checks$
DECLARE
  t0 timestamptz := date_trunc('hour', now()) + interval '30 days';
  v_failed boolean := false;
BEGIN
  PERFORM pg_temp.act_as('00000000-0000-4000-8000-0000000fd003');
  BEGIN
    PERFORM public.spacego_create_booking('zz-dl-venue', t0, t0 + interval '1 day', 'daily', 1, 100);
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM LIKE '%not on SpaceGo yet%' THEN
      v_failed := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'booking a directory listing should be refused';
  END IF;

  -- Asking SpaceGo for the space still works.
  PERFORM public.spacego_submit_enquiry('Directory Guest', 'dl-guest@example.invalid', '', 'Kaloor',
    'auditorium', 100, (now() + interval '7 days')::date, '', 'Please bring Directory test zz-dl-venue to SpaceGo');
END
$guest_checks$;
RESET ROLE;

DO $$ BEGIN RAISE NOTICE 'directory listings: all checks passed'; END $$;

ROLLBACK;
