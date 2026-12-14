-- SpaceGo: admins change account roles (20261212_spacego_admin_roles.sql).
-- Safe to run on STAGING: one transaction, rolled back at the end.
--   psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/admin_roles_test.sql
-- Success prints "admin roles: all checks passed".

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-0000000e0001', 'ar-admin@example.invalid', '{"role":"owner","full_name":"Role Admin"}'),
  ('00000000-0000-4000-8000-0000000e0002', 'ar-guest@example.invalid', '{"role":"seeker","full_name":"Role Guest"}'),
  ('00000000-0000-4000-8000-0000000e0003', 'ar-host@example.invalid', '{"role":"owner","full_name":"Role Host"}');
-- Staging and production have a trigger that only lets service_role or an
-- admin grant the admin role. Act as service_role for this fixture only.
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true); END $$;
UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-0000000e0001';
DO $$ BEGIN PERFORM set_config('request.jwt.claims', '', true); END $$;

-- Where that trigger doesn't exist (a local database), add a stand-in for
-- this transaction so the checks below cover it too.
DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.profiles'::regclass AND tgname = 'trg_protect_profile_role'
  ) THEN
    CREATE FUNCTION pg_temp.test_protect_role() RETURNS trigger LANGUAGE plpgsql AS $fn$
    BEGIN
      IF NEW.role::text = 'admin' AND OLD.role::text IS DISTINCT FROM 'admin'
         AND NOT public.is_admin()
         AND COALESCE(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') <> 'service_role' THEN
        RAISE EXCEPTION 'Only admins can grant the admin role' USING ERRCODE = '42501';
      END IF;
      RETURN NEW;
    END
    $fn$;
    CREATE TRIGGER trg_protect_profile_role BEFORE UPDATE ON public.profiles
      FOR EACH ROW EXECUTE FUNCTION pg_temp.test_protect_role();
  END IF;
END
$guard$;

CREATE FUNCTION pg_temp.act_as(p_uid text) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claim.sub', p_uid, true);
$$;

CREATE FUNCTION pg_temp.expect_error(p_sql text, p_state text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'expected SQLSTATE % from: %', p_state, p_sql;
EXCEPTION WHEN others THEN
  IF SQLSTATE <> p_state THEN
    RAISE EXCEPTION 'expected SQLSTATE % but got % (%) from: %', p_state, SQLSTATE, SQLERRM, p_sql;
  END IF;
END
$$;

SET LOCAL ROLE authenticated;

DO $checks$
DECLARE
  admin uuid := '00000000-0000-4000-8000-0000000e0001';
  guest uuid := '00000000-0000-4000-8000-0000000e0002';
  host uuid := '00000000-0000-4000-8000-0000000e0003';
  v_role text;
  v_count integer;
BEGIN
  -- Guests and hosts can't list accounts or change roles.
  PERFORM pg_temp.act_as(guest::text);
  PERFORM pg_temp.expect_error($$SELECT * FROM public.spacego_admin_list_profiles()$$, '42501');
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, %L)', guest, 'admin'), '42501');
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, %L)', host, 'seeker'), '42501');
  -- Nor straight through the table.
  PERFORM pg_temp.expect_error(format('UPDATE public.profiles SET role = %L WHERE id = %L', 'admin', guest), '42501');
  PERFORM pg_temp.act_as(host::text);
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, %L)', guest, 'owner'), '42501');

  -- An admin lists every account, test accounts included.
  PERFORM pg_temp.act_as(admin::text);
  SELECT count(*) INTO v_count FROM public.spacego_admin_list_profiles()
  WHERE id IN (admin, guest, host);
  IF v_count <> 3 THEN RAISE EXCEPTION 'admin list is missing accounts (% of 3)', v_count; END IF;
  SELECT l.role INTO v_role FROM public.spacego_admin_list_profiles() l WHERE l.id = host;
  IF v_role <> 'owner' THEN RAISE EXCEPTION 'admin list shows the wrong role: %', v_role; END IF;

  -- An admin makes the guest a host, then an admin, then a guest again.
  v_role := public.spacego_admin_set_role(guest, 'owner');
  IF v_role <> 'owner' OR (SELECT role::text FROM public.profiles WHERE id = guest) <> 'owner' THEN
    RAISE EXCEPTION 'guest was not made a host';
  END IF;
  PERFORM public.spacego_admin_set_role(guest, ' ADMIN ');
  IF (SELECT role::text FROM public.profiles WHERE id = guest) <> 'admin' THEN
    RAISE EXCEPTION 'guest was not made an admin';
  END IF;
  PERFORM public.spacego_admin_set_role(guest, 'seeker');
  IF (SELECT role::text FROM public.profiles WHERE id = guest) <> 'seeker' THEN
    RAISE EXCEPTION 'admin was not made a guest again';
  END IF;
  -- The same role again changes nothing and sends no notification.
  PERFORM public.spacego_admin_set_role(guest, 'seeker');

  -- Bad input.
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, %L)', guest, 'superuser'), '22023');
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, NULL)', guest), '22023');
  PERFORM pg_temp.expect_error($$SELECT public.spacego_admin_set_role('00000000-0000-4000-8000-0000000e00ff', 'owner')$$, 'P0002');
  PERFORM pg_temp.expect_error($$SELECT public.spacego_admin_set_role(NULL, 'owner')$$, 'P0002');

  -- An admin can't change their own role, so the last admin can't lock everyone out.
  PERFORM pg_temp.expect_error(format('SELECT public.spacego_admin_set_role(%L, %L)', admin, 'seeker'), '42501');
  IF (SELECT role::text FROM public.profiles WHERE id = admin) <> 'admin' THEN
    RAISE EXCEPTION 'admin lost their role';
  END IF;
END
$checks$;

-- The guest was told about each change (three changes, not four).
RESET ROLE;
DO $notified$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.spacego_notifications
  WHERE data ->> 'user_id' = '00000000-0000-4000-8000-0000000e0002'
    AND data ->> 'title' = 'Your account type changed';
  IF v_count <> 3 THEN RAISE EXCEPTION 'expected 3 role notifications, got %', v_count; END IF;

  -- Signed-out visitors can't call either function.
  IF has_function_privilege('anon', 'public.spacego_admin_set_role(uuid, text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.spacego_admin_list_profiles()', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute the admin role functions';
  END IF;

  RAISE NOTICE 'admin roles: all checks passed';
END
$notified$;

ROLLBACK;
