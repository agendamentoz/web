-- Auto-provision public.users when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (email, name, active, user_id)
  values (
    NEW.email,
    coalesce(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    true,
    NEW.id
  );
  return NEW;
end;
$$;

-- Create trigger (drop first if exists to avoid conflicts)
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();