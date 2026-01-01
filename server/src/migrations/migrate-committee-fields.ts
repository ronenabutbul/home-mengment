import { pool } from '../remult.config';

/**
 * Migration: Migrate committee fields
 * - Merge vat_number + business_registration_number → tax_id
 * - Remove accounting_method and fiscal_year_start_month
 * - Add business_identifier field
 */
export async function migrateCommitteeFields() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Starting committee fields migration...');

    // Step 1: Add tax_id column if it doesn't exist (it might already exist)
    await client.query(`
      ALTER TABLE committees 
      ADD COLUMN IF NOT EXISTS tax_id VARCHAR(50)
    `);

    // Step 2: Migrate data from vat_number or business_registration_number to tax_id
    // If tax_id is empty but vat_number or business_registration_number has value, copy it
    await client.query(`
      UPDATE committees 
      SET tax_id = COALESCE(
        NULLIF(tax_id, ''),
        vat_number,
        business_registration_number
      )
      WHERE tax_id IS NULL OR tax_id = ''
    `);

    // Step 3: Add business_identifier column
    await client.query(`
      ALTER TABLE committees 
      ADD COLUMN IF NOT EXISTS business_identifier VARCHAR(255) UNIQUE
    `);

    // Step 4: Remove accounting_method column (if exists)
    await client.query(`
      ALTER TABLE committees 
      DROP COLUMN IF EXISTS accounting_method
    `);

    // Step 5: Remove fiscal_year_start_month column (if exists)
    await client.query(`
      ALTER TABLE committees 
      DROP COLUMN IF EXISTS fiscal_year_start_month
    `);

    // Note: We keep vat_number and business_registration_number for now
    // to allow rollback if needed. They can be removed in a future migration
    // after verifying the migration was successful.

    await client.query('COMMIT');
    console.log('Committee fields migration completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in committee fields migration:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if called directly
if (require.main === module) {
  migrateCommitteeFields()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}




