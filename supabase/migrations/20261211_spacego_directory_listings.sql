-- SpaceGo: "Not on SpaceGo yet" listings (a directory of real venues).
--
-- Forward-only. Run as ONE transaction in the Supabase SQL editor, staging first.
-- Needs 20261205_spacego_new_types_and_demo_flag.sql. Safe to re-run.
--
-- A listing whose data has is_demo = true is now a directory entry: a real
-- venue that hasn't joined SpaceGo. The site shows it with its name, type, area
-- and where the details come from, without prices or a booking form, and
-- visitors can ask SpaceGo to bring it on board.
--
-- What it changes:
-- 1. New helper public.spacego_is_directory_listing(jsonb).
-- 2. public.spacego_guard_space_write():
--    - only an admin may add or change a directory entry, so hosts can't use
--      the mark to skip the checks below;
--    - a directory entry may leave capacity, square_feet and every price
--      empty, because SpaceGo doesn't know them and won't invent them. When a
--      value is given it is still checked as before. pricing must still be an
--      object with a currency.
-- 3. public.spacego_create_booking() refuses directory entries, so nobody can
--    book a venue that hasn't agreed to SpaceGo, even by calling the API.
--
-- Both functions are rewritten from their live definitions, so nothing else in
-- them changes; their owners, grants and settings stay as they are.
-- On the test site the existing demo listings (is_demo) become directory
-- entries too: they show as "Not on SpaceGo yet" and can't be booked.

BEGIN;

-- 1. Helper ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.spacego_is_directory_listing(p_data jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $fn$
  SELECT COALESCE(jsonb_typeof(p_data -> 'is_demo') = 'boolean'
                  AND (p_data ->> 'is_demo')::boolean, false);
$fn$;

COMMENT ON FUNCTION public.spacego_is_directory_listing(jsonb) IS
  'True when a listing is a directory entry (is_demo = true): a real venue that has not joined SpaceGo and cannot be booked.';

REVOKE ALL ON FUNCTION public.spacego_is_directory_listing(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.spacego_is_directory_listing(jsonb) TO anon, authenticated, service_role;

-- 2 and 3. Rewrites -------------------------------------------------------------
DO $rewrite$
DECLARE
  v_oid oid;
  v_n integer;
  v_def text;
  v_new_def text;
  v_marker CONSTANT text := 'public.spacego_is_directory_listing(';
  v_old text[];
  v_new text[];
  i integer;
BEGIN
  -- 2. spacego_guard_space_write ---------------------------------------------
  SELECT count(*), min(p.oid) INTO v_n, v_oid
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'spacego_guard_space_write' AND p.prokind = 'f';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one function public.spacego_guard_space_write, found %', v_n;
  END IF;

  v_def := pg_get_functiondef(v_oid);
  IF position('''parking'', ''auditorium''' IN v_def) = 0 THEN
    RAISE EXCEPTION 'Apply 20261205_spacego_new_types_and_demo_flag.sql first';
  END IF;

  IF position(v_marker IN v_def) = 0 THEN
    v_old := ARRAY[
      'v_capacity := public.spacego_try_integer(NEW.data ->> ''capacity'');',
      'IF v_capacity IS NULL OR v_capacity NOT BETWEEN 1 AND 1000000 THEN',
      'IF v_square_feet IS NULL OR v_square_feet NOT BETWEEN 1 AND 1000000000 THEN',
      'IF public.spacego_try_numeric(v_pricing ->> ''hourly'') IS NULL'
    ];
    v_new := ARRAY[
      'IF NOT v_is_admin AND (public.spacego_is_directory_listing(NEW.data)'
        || ' OR (TG_OP = ''UPDATE'' AND public.spacego_is_directory_listing(OLD.data))) THEN'
        || ' RAISE EXCEPTION ''Only admins may add or change directory listings'' USING ERRCODE = ''42501'';'
        || ' END IF; '
        || 'v_capacity := public.spacego_try_integer(NEW.data ->> ''capacity'');',
      'IF (v_capacity IS NULL AND NOT public.spacego_is_directory_listing(NEW.data))'
        || ' OR v_capacity NOT BETWEEN 1 AND 1000000 THEN',
      'IF (v_square_feet IS NULL AND NOT public.spacego_is_directory_listing(NEW.data))'
        || ' OR v_square_feet NOT BETWEEN 1 AND 1000000000 THEN',
      'IF NOT public.spacego_is_directory_listing(NEW.data)'
        || ' AND public.spacego_try_numeric(v_pricing ->> ''hourly'') IS NULL'
    ];
    v_new_def := v_def;
    FOR i IN 1 .. array_length(v_old, 1) LOOP
      IF (length(v_new_def) - length(replace(v_new_def, v_old[i], ''))) / length(v_old[i]) <> 1 THEN
        RAISE EXCEPTION 'Check % not found exactly once in public.spacego_guard_space_write', i;
      END IF;
      v_new_def := replace(v_new_def, v_old[i], v_new[i]);
    END LOOP;

    EXECUTE v_new_def;

    IF position(v_marker IN pg_get_functiondef(v_oid)) = 0 THEN
      RAISE EXCEPTION 'Rewrite of public.spacego_guard_space_write did not take effect';
    END IF;
  END IF;

  -- 3. spacego_create_booking -------------------------------------------------
  IF to_regprocedure('public.spacego_create_booking(text,timestamp with time zone,timestamp with time zone,text,integer,integer,text)') IS NULL THEN
    RAISE EXCEPTION 'public.spacego_create_booking with the expected arguments was not found';
  END IF;
  SELECT count(*), min(p.oid) INTO v_n, v_oid
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'spacego_create_booking' AND p.prokind = 'f';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one function public.spacego_create_booking, found %', v_n;
  END IF;

  v_def := pg_get_functiondef(v_oid);
  IF position(v_marker IN v_def) = 0 THEN
    v_old := ARRAY['IF COALESCE(v_space ->> ''status'', '''') <> ''published'' THEN'];
    v_new := ARRAY[
      'IF public.spacego_is_directory_listing(v_space) THEN'
        || ' RAISE EXCEPTION ''This venue is not on SpaceGo yet, so it cannot be booked here'' USING ERRCODE = ''22023'';'
        || ' END IF; '
        || 'IF COALESCE(v_space ->> ''status'', '''') <> ''published'' THEN'
    ];
    IF (length(v_def) - length(replace(v_def, v_old[1], ''))) / length(v_old[1]) <> 1 THEN
      RAISE EXCEPTION 'Status check not found exactly once in public.spacego_create_booking';
    END IF;

    EXECUTE replace(v_def, v_old[1], v_new[1]);

    IF position(v_marker IN pg_get_functiondef(v_oid)) = 0 THEN
      RAISE EXCEPTION 'Rewrite of public.spacego_create_booking did not take effect';
    END IF;
  END IF;
END
$rewrite$;

COMMIT;
