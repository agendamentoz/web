-- RLS is enabled on business_units but there are no SELECT policies.
-- This causes the frontend query for business_unit IDs to return []
-- even though rows exist in the table.

-- Allow all authenticated users to view business_units from their organization
DROP POLICY IF EXISTS "Users can view their org business units" ON public.business_units;
CREATE POLICY "Users can view their org business units"
  ON public.business_units FOR SELECT
  USING (
    organization_id = (SELECT organization_id FROM public.users WHERE id = auth.uid())
  );

-- Admins can manage business_units
DROP POLICY IF EXISTS "Admins can insert business units" ON public.business_units;
CREATE POLICY "Admins can insert business units"
  ON public.business_units FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update business units" ON public.business_units;
CREATE POLICY "Admins can update business units"
  ON public.business_units FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can delete business units" ON public.business_units;
CREATE POLICY "Admins can delete business units"
  ON public.business_units FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
