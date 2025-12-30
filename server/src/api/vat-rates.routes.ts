import { Router } from 'express';
import { pool } from '../remult.config';

const router = Router();

/**
 * GET /api/vat-rates
 * Get all active VAT rates
 */
router.get('/', async (req, res) => {
  try {
    // Check if table exists, if not create it with default values
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'vat_rates'
      )
    `);
    
    if (!tableCheck.rows[0].exists) {
      // Create table if it doesn't exist
      await pool.query(`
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
      await pool.query(`
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = CURRENT_TIMESTAMP;
          RETURN NEW;
        END;
        $$ language 'plpgsql'
      `);
      
      await pool.query(`
        DROP TRIGGER IF EXISTS update_vat_rates_updated_at ON vat_rates;
        CREATE TRIGGER update_vat_rates_updated_at 
          BEFORE UPDATE ON vat_rates
          FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
      `);
      
      // Update existing 17% rate to 18% if exists
      await pool.query(`
        UPDATE vat_rates 
        SET rate = 18.00, description = 'שיעור מע"מ רגיל', updated_at = CURRENT_TIMESTAMP
        WHERE rate = 17.00
      `);
      
      // Insert default VAT rates
      await pool.query(`
        INSERT INTO vat_rates (rate, description, is_active)
        VALUES 
          (0.00, 'פטור ממע"מ', true),
          (8.50, 'שיעור מע"מ מופחת', true),
          (18.00, 'שיעור מע"מ רגיל', true)
        ON CONFLICT (rate) DO NOTHING
      `);
    }
    
    const result = await pool.query(
      'SELECT id, rate, description, is_active FROM vat_rates WHERE is_active = true ORDER BY rate ASC'
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching VAT rates:', error);
    console.error('Error details:', error.message, error.code);
    res.status(500).json({ 
      error: 'Failed to fetch VAT rates',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/vat-rates/all
 * Get all VAT rates (including inactive)
 */
router.get('/all', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, rate, description, is_active FROM vat_rates ORDER BY rate ASC'
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching all VAT rates:', error);
    res.status(500).json({ error: 'Failed to fetch VAT rates' });
  }
});

export default router;

