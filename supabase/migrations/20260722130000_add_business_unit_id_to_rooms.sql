-- Add business_unit_id to rooms if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'rooms' AND column_name = 'business_unit_id'
  ) THEN
    ALTER TABLE public.rooms ADD COLUMN business_unit_id UUID REFERENCES public.business_units(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Remove old organization_id column from rooms if still present (superseded by business_unit_id)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'rooms' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE public.rooms DROP COLUMN organization_id;
  END IF;
END $$;

-- Update rooms RLS to filter via business_units.organization_id = user's organization_id
DROP POLICY IF EXISTS "Users can view rooms from their organization" ON public.rooms;

CREATE POLICY "Users can view rooms from their organization"
  ON public.rooms FOR SELECT
  USING (
    business_unit_id IN (
      SELECT id FROM public.business_units
      WHERE organization_id = (SELECT organization_id FROM public.users WHERE id = auth.uid())
    )
  );
