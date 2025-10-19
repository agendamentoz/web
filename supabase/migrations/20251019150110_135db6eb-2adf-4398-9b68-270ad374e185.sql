-- Remove the auth.users trigger and its function to unblock Authentication UI
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();