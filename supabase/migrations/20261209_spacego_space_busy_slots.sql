-- SpaceGo: a public calendar of when a published space is already booked.
--
-- Forward-only. Run as ONE transaction in the Supabase SQL editor, staging
-- first, then production, after 20261208_spacego_rate_limits.sql. Safe to
-- re-run. It adds one read-only function and changes no table, row or
-- existing function. Check it afterwards with
-- supabase/tests/space_busy_slots_test.sql.
--
-- Why: the MCP server (/api/mcp) and the listing page need to tell a guest
-- whether a time is free before they ask for it. Bookings are private (RLS
-- shows each guest only their own), so signed-out callers had no way to know.
--
-- What it returns: only the start and end of confirmed bookings (approved or
-- completed: the ones that hold the space, exactly as spacego_create_booking
-- checks them) for ONE published, approved space, inside a window of at most
-- 100 days. No booking id, guest, price or status leaves the database.
-- Pending requests are not returned: they don't hold the space.

BEGIN;

CREATE OR REPLACE FUNCTION public.spacego_space_busy_slots(
  p_space_id text,
  p_from timestamptz,
  p_to timestamptz
)
RETURNS TABLE (start_at timestamptz, end_at timestamptz)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  IF p_space_id IS NULL OR btrim(p_space_id) = '' OR length(p_space_id) > 200 THEN
    RAISE EXCEPTION 'A valid space id is required' USING ERRCODE = '22023';
  END IF;
  IF p_from IS NULL OR p_to IS NULL OR p_to <= p_from THEN
    RAISE EXCEPTION 'The window must end after it starts' USING ERRCODE = '22023';
  END IF;
  IF p_to - p_from > interval '100 days' THEN
    RAISE EXCEPTION 'The window can be at most 100 days' USING ERRCODE = '22023';
  END IF;

  -- Only spaces anyone can already see (published and approved).
  IF NOT EXISTS (
    SELECT 1 FROM public.spacego_public_spaces v WHERE v.id = btrim(p_space_id)
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    public.spacego_try_timestamptz(b.data ->> 'start_date'),
    public.spacego_try_timestamptz(b.data ->> 'end_date')
  FROM public.spacego_bookings b
  WHERE b.data ->> 'space_id' = btrim(p_space_id)
    AND COALESCE(b.data ->> 'status', '') IN ('approved', 'completed')
    AND public.spacego_try_timestamptz(b.data ->> 'start_date') IS NOT NULL
    AND public.spacego_try_timestamptz(b.data ->> 'end_date') IS NOT NULL
    AND public.spacego_try_timestamptz(b.data ->> 'start_date') < p_to
    AND public.spacego_try_timestamptz(b.data ->> 'end_date') > p_from
  ORDER BY 1
  LIMIT 500;
END;
$fn$;

COMMENT ON FUNCTION public.spacego_space_busy_slots(text, timestamptz, timestamptz) IS
  'Start and end of confirmed bookings for one published space within at most 100 days. No guest, price or booking details.';

REVOKE ALL ON FUNCTION public.spacego_space_busy_slots(text, timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.spacego_space_busy_slots(text, timestamptz, timestamptz) TO anon, authenticated;

COMMIT;
