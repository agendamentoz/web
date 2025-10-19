-- Fix overly permissive RLS policies on users and appointments tables

-- 1. Drop the overly permissive "Users can view all users" policy
DROP POLICY IF EXISTS "Users can view all users" ON public.users;

-- 2. Create restrictive policy for users to view only their own record
CREATE POLICY "Users can view own record" ON public.users
  FOR SELECT 
  USING (
    id IN (
      SELECT u.id FROM public.users u 
      WHERE u.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )::text
    )
  );

-- 3. Create policy for admins to view all users
CREATE POLICY "Admins can view all users" ON public.users
  FOR SELECT 
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 4. Drop the overly permissive "Users can view all appointments" policy
DROP POLICY IF EXISTS "Users can view all appointments" ON public.appointments;

-- 5. Create restrictive policy for users to view only their own appointments
CREATE POLICY "Users can view own appointments" ON public.appointments
  FOR SELECT 
  USING (
    user_id IN (
      SELECT u.id FROM public.users u 
      WHERE u.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )::text
    )
  );

-- 6. Create policy for admins to view all appointments (already covered by "Admins can manage all appointments" but being explicit)
CREATE POLICY "Admins can view all appointments" ON public.appointments
  FOR SELECT 
  USING (public.has_role(auth.uid(), 'admin'::app_role));