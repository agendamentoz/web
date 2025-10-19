-- Fix security warning: Add search_path to update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix security warning: Add search_path to validate_appointment function
CREATE OR REPLACE FUNCTION public.validate_appointment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Validate recurrence values
  IF NEW.recurrence NOT IN ('none', 'weekly', 'biweekly') THEN
    RAISE EXCEPTION 'Invalid recurrence type. Must be: none, weekly, or biweekly';
  END IF;
  
  -- Validate non-recurring appointments have date
  IF NEW.recurrence = 'none' AND NEW.date IS NULL THEN
    RAISE EXCEPTION 'Non-recurring appointments must have a date';
  END IF;
  
  -- Validate recurring appointments have day_of_week and start_date
  IF NEW.recurrence != 'none' AND (NEW.day_of_week IS NULL OR NEW.start_date IS NULL) THEN
    RAISE EXCEPTION 'Recurring appointments must have day_of_week and start_date';
  END IF;
  
  -- Validate day_of_week is between 0-6
  IF NEW.day_of_week IS NOT NULL AND (NEW.day_of_week < 0 OR NEW.day_of_week > 6) THEN
    RAISE EXCEPTION 'day_of_week must be between 0 (Sunday) and 6 (Saturday)';
  END IF;
  
  RETURN NEW;
END;
$$;