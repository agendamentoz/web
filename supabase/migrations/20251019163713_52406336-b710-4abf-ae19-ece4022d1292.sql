-- Remove recursive admin SELECT policy on users to fix login
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;

-- Ensure our non-recursive SELECT policy remains active
DO $$ BEGIN
  PERFORM 1 FROM pg_policies 
   WHERE schemaname='public' AND tablename='users' AND policyname='Users can view own and supervisor record';
  IF NOT FOUND THEN
    CREATE POLICY "Users can view own and supervisor record" ON public.users
      FOR SELECT USING ( public.can_view_user(auth.uid(), id) );
  END IF;
END $$;