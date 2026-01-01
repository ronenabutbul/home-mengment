-- Add read_by_users column to messages table
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS read_by_users JSONB DEFAULT '[]'::jsonb;










