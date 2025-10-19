-- Add policy for users to view their own record or their supervisor's record
CREATE POLICY "Users can view own and supervisor records" ON public.users
  FOR SELECT USING ( public.can_view_user(auth.uid(), id) );
