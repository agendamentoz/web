-- Update RLS policy to allow users to view their own record AND their supervisor's record

DROP POLICY IF EXISTS "Users can view own record" ON public.users;
DROP POLICY IF EXISTS "Users can view own and supervisor record" ON public.users;

CREATE POLICY "Users can view own and supervisor record" ON public.users
  FOR SELECT 
  USING (
    -- User can view their own record
    id IN (
      SELECT u.id FROM public.users u 
      WHERE u.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )::text
    )
    OR
    -- User can view their supervisor's record
    id IN (
      SELECT u.user_id FROM public.users u 
      WHERE u.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )::text
      AND u.user_id IS NOT NULL
    )
  );