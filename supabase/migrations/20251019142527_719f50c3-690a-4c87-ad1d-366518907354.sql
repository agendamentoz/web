-- Create admin user in users table
INSERT INTO public.users (name, email, active)
VALUES ('Administrador', 'admin@estacio.br', true)
ON CONFLICT (email) DO NOTHING;

-- Associate with admin role
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role
FROM public.users
WHERE email = 'admin@estacio.br'
ON CONFLICT (user_id, role) DO NOTHING;