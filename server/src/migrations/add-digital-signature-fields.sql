-- Add digital signature fields to receipts table
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signature_public_key TEXT;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signature_algorithm VARCHAR(50);
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signature_timestamp TIMESTAMP;











