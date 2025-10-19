-- Add admin role to the admin@estacio.br user
INSERT INTO user_roles (user_id, role)
SELECT u.id, 'admin'::app_role
FROM users u
WHERE u.email = 'admin@estacio.br'
ON CONFLICT (user_id, role) DO NOTHING;