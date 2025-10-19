-- Adjust RLS policies for appointments table
-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Users can view all appointments" ON public.appointments;
DROP POLICY IF EXISTS "Users can create their own appointments" ON public.appointments;
DROP POLICY IF EXISTS "Admins can manage all appointments" ON public.appointments;
DROP POLICY IF EXISTS "Users can update their own appointments" ON public.appointments;
DROP POLICY IF EXISTS "Users can delete their own appointments" ON public.appointments;

-- All authenticated users can view all appointments
CREATE POLICY "Authenticated users can view all appointments" ON public.appointments
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Users can create their own appointments
CREATE POLICY "Users can create their own appointments" ON public.appointments
  FOR INSERT WITH CHECK (
    user_id IN (
      SELECT id FROM public.users WHERE email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- Admins can manage all appointments (SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Admins can manage all appointments" ON public.appointments
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Users can delete their own appointments
CREATE POLICY "Users can delete their own appointments" ON public.appointments
  FOR DELETE USING (
    user_id IN (
      SELECT id FROM public.users WHERE email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- No policy for UPDATE except for admins (covered by FOR ALL above)
