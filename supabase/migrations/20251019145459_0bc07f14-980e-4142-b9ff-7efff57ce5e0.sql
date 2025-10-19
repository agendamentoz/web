-- 1) Remove supervisor_id foreign key and column if present (fixes 23503 errors)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='users' AND column_name='supervisor_id'
  ) THEN
    -- Drop FK constraint if it exists
    IF EXISTS (
      SELECT 1
      FROM information_schema.table_constraints tc
      WHERE tc.table_schema='public' AND tc.table_name='users' AND tc.constraint_name='users_supervisor_id_fkey'
    ) THEN
      EXECUTE 'ALTER TABLE public.users DROP CONSTRAINT users_supervisor_id_fkey';
    END IF;

    -- Drop the column
    EXECUTE 'ALTER TABLE public.users DROP COLUMN supervisor_id';
  END IF;
END $$;

-- 2) Make handle_new_user idempotent and ensure linkage by email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert only if email doesn't already exist
  INSERT INTO public.users (email, name, active, user_id)
  SELECT NEW.email,
         COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
         true,
         NEW.id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.users WHERE email = NEW.email
  );

  -- Ensure user_id linkage is correct when record pre-exists
  UPDATE public.users
    SET user_id = NEW.id
  WHERE email = NEW.email AND (user_id IS DISTINCT FROM NEW.id);

  RETURN NEW;
END;
$$;

-- 3) Ensure trigger is wired to updated function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();