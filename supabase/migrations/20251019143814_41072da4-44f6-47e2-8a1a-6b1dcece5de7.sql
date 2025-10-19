-- Delete existing admin user and recreate properly linked
DO $$
DECLARE
  new_auth_user_id uuid;
  new_public_user_id uuid;
BEGIN
  -- Delete existing records for admin@estacio.br
  DELETE FROM public.user_roles 
  WHERE user_id IN (
    SELECT id FROM public.users WHERE email = 'admin@estacio.br'
  ) OR user_id IN (
    SELECT id FROM auth.users WHERE email = 'admin@estacio.br'
  );
  
  DELETE FROM public.users WHERE email = 'admin@estacio.br';
  
  -- Delete from auth.users (this will be done via Supabase dashboard or API)
  -- We'll handle this through the auth admin API
END $$;

-- Note: After running this migration, you need to:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Delete the user admin@estacio.br if it exists
-- 3. Create a new user with email: admin@estacio.br and password: aq1sw2de3
-- 4. Then run the following to create the public records:

-- This part will be executed after the auth user is created
-- INSERT INTO public.users (email, name, active, user_id)
-- VALUES (
--   'admin@estacio.br',
--   'Administrador',
--   true,
--   (SELECT id FROM auth.users WHERE email = 'admin@estacio.br')
-- );

-- INSERT INTO public.user_roles (user_id, role)
-- VALUES (
--   (SELECT id FROM auth.users WHERE email = 'admin@estacio.br'),
--   'admin'
-- );