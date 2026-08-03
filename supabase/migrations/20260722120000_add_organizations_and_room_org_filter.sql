-- Create organizations table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label VARCHAR NOT NULL,
  img_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add organization_id to users if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE public.users ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add organization_id to rooms if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'rooms' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE public.rooms ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Enable RLS on organizations
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Allow all users to view organizations (needed for logo display)
CREATE POLICY "Users can view organizations"
  ON public.organizations FOR SELECT
  USING (true);

-- Update rooms RLS: users can only view rooms from their organization
DROP POLICY IF EXISTS "Users can view all rooms" ON public.rooms;
CREATE POLICY "Users can view rooms from their organization"
  ON public.rooms FOR SELECT
  USING (
    organization_id IS NULL OR
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );
