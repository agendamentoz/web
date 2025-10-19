-- Fix has_role to map auth.uid() -> public.users.id via email
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (
      select u.id
      from public.users u
      where u.email = (
        select au.email
        from auth.users au
        where au.id = _user_id
      )::text
    )
    and ur.role = _role
  );
$$;