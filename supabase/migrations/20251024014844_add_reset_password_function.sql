-- Function to reset user password (admin only)
-- This function runs with elevated privileges to update auth.users
CREATE OR REPLACE FUNCTION reset_user_password(_user_email TEXT, _new_password TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth
AS $$
DECLARE
  _user_id UUID;
  _encrypted_password TEXT;
BEGIN
  -- Check if caller is admin (using the public schema function)
  IF NOT (SELECT public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Access denied: Admin privileges required';
  END IF;

  -- Find user by email
  SELECT id INTO _user_id
  FROM auth.users
  WHERE email = _user_email;

  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Generate encrypted password (Supabase uses bcrypt)
  -- Note: This is a simplified approach. In production, you might want to use Supabase's built-in functions
  _encrypted_password := crypt(_new_password, gen_salt('bf', 10));

  -- Update the password in auth.users
  UPDATE auth.users
  SET encrypted_password = _encrypted_password,
      updated_at = NOW()
  WHERE id = _user_id;

  RETURN TRUE;
END;
$$;

-- Grant execute permission to authenticated users (the function checks for admin internally)
GRANT EXECUTE ON FUNCTION reset_user_password(TEXT, TEXT) TO authenticated;
