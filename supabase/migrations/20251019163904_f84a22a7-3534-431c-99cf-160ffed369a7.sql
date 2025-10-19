-- Update RLS helper function to allow own record by email OR supervisor by user_id
CREATE OR REPLACE FUNCTION public.can_view_user(_viewer uuid, _target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  WITH viewer AS (
    SELECT au.email::text AS email
    FROM auth.users au
    WHERE au.id = _viewer
  )
  SELECT EXISTS (
    -- Own record if target row email matches viewer email
    SELECT 1
    FROM public.users t, viewer v
    WHERE t.id = _target AND t.email = v.email
  )
  OR EXISTS (
    -- Supervisor record (target is supervisor id referenced by viewer row)
    SELECT 1
    FROM public.users u, viewer v
    WHERE u.email = v.email AND u.user_id = _target
  );
$$;

-- Ensure function permissions
REVOKE ALL ON FUNCTION public.can_view_user(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_user(uuid, uuid) TO authenticated, anon, service_role;

-- Re-add safe admin SELECT policy using has_role()
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
CREATE POLICY "Admins can view all users" ON public.users
  FOR SELECT USING ( public.has_role(auth.uid(), 'admin') );