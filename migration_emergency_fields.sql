-- Add reason and symptoms columns to emergency_queue table
ALTER TABLE emergency_queue 
ADD COLUMN IF NOT EXISTS reason VARCHAR(100),
ADD COLUMN IF NOT EXISTS symptoms TEXT;

-- Update existing emergency queue entries
UPDATE emergency_queue SET reason = 'unknown', symptoms = 'Not specified' WHERE reason IS NULL;
