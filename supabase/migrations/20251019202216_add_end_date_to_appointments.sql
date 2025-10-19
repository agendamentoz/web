-- Add end_date column to appointments table to track when appointments end
ALTER TABLE public.appointments ADD COLUMN end_date DATE;

-- Add comment to explain the column
COMMENT ON COLUMN public.appointments.end_date IS 'Date when the appointment ends. Null means the appointment is still active.';
