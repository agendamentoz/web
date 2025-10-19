-- Replace recursive RLS with SECURITY DEFINER function to avoid recursion
DROP POLICY IF EXISTS "Users can view own and supervisor record" ON public.users;

-- Create helper function
CREATE OR REPLACE FUNCTION public.can_view_user(_viewer uuid, _target uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  -- Get viewer email from auth
  SELECT au.email::text INTO v_email FROM auth.users au WHERE au.id = _viewer;

  IF v_email IS NULL THEN
    RETURN false;
  END IF;

  -- Own record
  IF EXISTS (
    SELECT 1 FROM public.users u WHERE u.email = v_email AND u.id = _target
  ) THEN
    RETURN true;
  END IF;

  -- Supervisor record (target is the supervisor of the viewer)
  IF EXISTS (
    SELECT 1 FROM public.users u WHERE u.email = v_email AND u.user_id = _target
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Ensure function is callable from policies
REVOKE ALL ON FUNCTION public.can_view_user(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_user(uuid, uuid) TO authenticated, anon, service_role;

-- Recreate policy using function (admins already have their own policy)
CREATE POLICY "Users can view own and supervisor record" ON public.users
  FOR SELECT USING ( public.can_view_user(auth.uid(), id) );