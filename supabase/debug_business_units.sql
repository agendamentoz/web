-- Check if business_units rows exist for this org
SELECT id, name, organization_id, is_avaliable
FROM public.business_units
WHERE organization_id = '11df5668-e323-4b86-ae3c-163da6e44133';

-- Check RLS policies on business_units
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'business_units';

-- Check if RLS is enabled on business_units
SELECT relname, relrowsecurity
FROM pg_class
WHERE relname = 'business_units';
