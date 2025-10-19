-- Rename supervisor_id to user_id in users table
ALTER TABLE public.users 
RENAME COLUMN supervisor_id TO user_id;