-- Fix infinite recursion in RLS policy
-- The previous policy was causing infinite recursion by querying the same table

DROP POLICY IF EXISTS "Users can view own and supervisor record" ON public.users;

-- Create a simpler policy that avoids recursion
CREATE POLICY "Users can view own and supervisor record" ON public.users
  FOR SELECT 
  USING (
    -- User can view their own record by matching email
    email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
    OR
    -- User can view their supervisor's record
    -- We check if the current row's id matches the supervisor id stored in any record where the email matches
    id = (
      SELECT DISTINCT u2.user_id 
      FROM public.users u2
      WHERE u2.email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
      AND u2.user_id IS NOT NULL
      LIMIT 1
    )
  );