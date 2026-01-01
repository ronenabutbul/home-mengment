-- Clear all data from database
-- This script deletes all data from all tables in the correct order
-- to respect foreign key constraints

-- Disable foreign key checks temporarily (PostgreSQL doesn't support this directly,
-- so we'll delete in the correct order)

-- Delete data from tables with foreign keys first (child tables)
TRUNCATE TABLE survey_participants CASCADE;
TRUNCATE TABLE survey_responses CASCADE;
TRUNCATE TABLE survey_options CASCADE;
TRUNCATE TABLE survey_questions CASCADE;
TRUNCATE TABLE surveys CASCADE;
TRUNCATE TABLE committee_inquiries CASCADE;
TRUNCATE TABLE broadcast_messages CASCADE;
TRUNCATE TABLE inquiry_messages CASCADE;
TRUNCATE TABLE owner_inquiries CASCADE;
TRUNCATE TABLE payment_reminders CASCADE;
TRUNCATE TABLE audit_log CASCADE;
TRUNCATE TABLE meetings CASCADE;
TRUNCATE TABLE vote_responses CASCADE;
TRUNCATE TABLE votes CASCADE;
TRUNCATE TABLE maintenance_requests CASCADE;
TRUNCATE TABLE contractors CASCADE;
TRUNCATE TABLE documents CASCADE;
TRUNCATE TABLE budget CASCADE;
TRUNCATE TABLE cash_flow CASCADE;
TRUNCATE TABLE notifications CASCADE;
TRUNCATE TABLE messages CASCADE;
TRUNCATE TABLE expenses CASCADE;
TRUNCATE TABLE apartment_monthly_payments CASCADE;
TRUNCATE TABLE payments CASCADE;
TRUNCATE TABLE receipt_items CASCADE;
TRUNCATE TABLE receipts CASCADE;
TRUNCATE TABLE apartments CASCADE;
TRUNCATE TABLE buildings CASCADE;
TRUNCATE TABLE owners CASCADE;
TRUNCATE TABLE invoice_items CASCADE;
TRUNCATE TABLE invoices CASCADE;
TRUNCATE TABLE customers CASCADE;
TRUNCATE TABLE products_services CASCADE;
TRUNCATE TABLE vat_returns CASCADE;
TRUNCATE TABLE allocation_numbers CASCADE;
TRUNCATE TABLE document_series CASCADE;

-- Delete from junction tables
TRUNCATE TABLE user_committees CASCADE;
TRUNCATE TABLE user_businesses CASCADE;

-- Delete from main entity tables
TRUNCATE TABLE committees CASCADE;
TRUNCATE TABLE businesses CASCADE;

-- Finally, delete users (this will cascade to owner_id references)
-- Note: We need to handle owner_id separately since it's a self-reference
-- First, clear owner_id references
UPDATE users SET owner_id = NULL;
TRUNCATE TABLE users CASCADE;

-- Reset sequences if any (PostgreSQL uses sequences for auto-increment, but we use UUIDs)
-- No sequences to reset since we're using UUIDs

-- Note: This script preserves the table structure, only deletes data
-- To completely recreate the database, run schema.sql after this



