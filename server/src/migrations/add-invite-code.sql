-- Migration: Add invite_code and is_active columns to committees table
-- Run this if the columns don't exist

-- Add invite_code column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'committees' AND column_name = 'invite_code'
    ) THEN
        ALTER TABLE committees ADD COLUMN invite_code VARCHAR(255) UNIQUE;
    END IF;
END $$;

-- Add is_active column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'committees' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE committees ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
END $$;











