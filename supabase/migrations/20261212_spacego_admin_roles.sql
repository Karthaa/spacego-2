-- SpaceGo: admins change account roles from the Users page.
--
-- Forward-only. Run as ONE transaction in the Supabase SQL editor, staging
-- first, then production. Needs 20261120 and 20261121. Safe to re-run.
--
-- What it adds:
-- 1. public.spacego_admin_set_role(p_user_id uuid, p_role text): an admin sets
--    another account's role to seeker, owner or admin.
--    - Only admins may call it. Everyone else gets 42501.
--    - An admin can't change their own role, so the last admin can never
--      remove themselves and lock everyone out.
--    - Setting the role an account already has changes nothing.
--    - The account gets a notification saying what changed.
--    It runs with the caller's session, so the trg_protect_profile_role
--    trigger that staging and production have (it only lets an admin or
--    service_role grant the admin role) still sees an admin and allows it.
-- 2. public.spacego_admin_list_profiles(): every account's id, email, name,
--    role and sign-up date, newest first, for admins only. Admins can already
--    read profiles through RLS; this keeps the columns to what the page needs.
--
-- Nothing else changes: users still can't change their own role, and sign-up
-- still only creates seeker or owner accounts.
--
-- To undo:
--   DROP FUNCTION IF EXISTS public.spacego_admin_set_role(uuid, text);
--   DROP FUNCTION IF EXISTS public.spacego_admin_list_profiles();
--
-- Check it afterwards with supabase/tests/admin_roles_test.sql.

BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL
     OR to_regprocedure('public.spacego_create_notification(text,text,text,text,text)') IS NULL THEN
    RAISE EXCEPTION 'Apply 20261120 and 20261121 SpaceGo migrations first';
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.spacego_admin_set_role(p_user_id uuid, p_role text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_role text := lower(btrim(COALESCE(p_role, '')));
  -- %TYPE follows the column, so this works whether profiles.role is text or
  -- an enum (older projects such as staging).
  v_new public.profiles.role%TYPE;
  v_old text;
  v_label text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only SpaceGo admins can change roles' USING ERRCODE = '42501';
  END IF;
  IF v_role NOT IN ('seeker', 'owner', 'admin') THEN
    RAISE EXCEPTION 'Choose guest, host or admin' USING ERRCODE = '22023';
  END IF;
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Account not found' USING ERRCODE = 'P0002';
  END IF;
  IF p_user_id = v_uid THEN
    RAISE EXCEPTION 'You can''t change your own role. Ask another admin.' USING ERRCODE = '42501';
  END IF;

  SELECT p.role::text INTO v_old FROM public.profiles p WHERE p.id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_old = v_role THEN
    RETURN v_role;
  END IF;

  v_new := v_role;
  UPDATE public.profiles SET role = v_new WHERE id = p_user_id;

  v_label := CASE v_role WHEN 'seeker' THEN 'guest' WHEN 'owner' THEN 'host' ELSE 'admin' END;
  PERFORM public.spacego_create_notification(
    p_user_id::text,
    'Your account type changed',
    'A SpaceGo admin changed your account to ' || v_label || '. Sign out and back in to see the right dashboard.',
    'system',
    NULL
  );

  RETURN v_role;
END;
$$;

REVOKE ALL ON FUNCTION public.spacego_admin_set_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spacego_admin_set_role(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.spacego_admin_list_profiles()
RETURNS TABLE (id uuid, email text, full_name text, role text, created_at timestamptz)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only SpaceGo admins can list accounts' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT p.id, p.email::text, p.full_name::text, p.role::text, p.created_at
    FROM public.profiles p
    ORDER BY p.created_at DESC NULLS LAST, p.id
    LIMIT 2000;
END;
$$;

REVOKE ALL ON FUNCTION public.spacego_admin_list_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spacego_admin_list_profiles() TO authenticated;

COMMIT;
