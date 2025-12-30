import { pool } from '../remult.config';

/**
 * Migration: Create vat_rates table with predefined rates
 * Standard VAT rates in Israel: 0%, 8.5%, 18%
 */
export async function createVATRatesTable() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Creating vat_rates table...');

    // Create vat_rates table
    await client.query(`
      CREATE TABLE IF NOT EXISTS vat_rates (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        rate DECIMAL(5, 2) NOT NULL UNIQUE,
        description VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create trigger for updated_at
    await client.query(`
      DROP TRIGGER IF EXISTS update_vat_rates_updated_at ON vat_rates;
      CREATE TRIGGER update_vat_rates_updated_at 
        BEFORE UPDATE ON vat_rates
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);

    // Insert standard VAT rates (if they don't exist)
    // Update existing 17% to 18% if exists
    await client.query(`
      UPDATE vat_rates 
      SET rate = 18.00, description = 'שיעור מע"מ רגיל', updated_at = CURRENT_TIMESTAMP
      WHERE rate = 17.00
    `);

    await client.query(`
      INSERT INTO vat_rates (rate, description, is_active)
      VALUES 
        (0.00, 'פטור ממע"מ', true),
        (8.50, 'שיעור מע"מ מופחת', true),
        (18.00, 'שיעור מע"מ רגיל', true)
      ON CONFLICT (rate) DO NOTHING
    `);

    await client.query('COMMIT');
    console.log('VAT rates table created successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating VAT rates table:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if called directly
if (require.main === module) {
  createVATRatesTable()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

