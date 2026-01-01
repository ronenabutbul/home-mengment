import { pool } from '../remult.config';

async function migrate() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    console.log('Starting migration: Add business type support...');

    // Step 1: Add business_type and related fields to committees
    console.log('Step 1: Adding business_type and related fields to committees...');
    
    // Check if business_type column already exists
    const checkBusinessType = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'committees' AND column_name = 'business_type'
    `);

    if (checkBusinessType.rows.length === 0) {
      await client.query(`
        ALTER TABLE committees 
        ADD COLUMN business_type VARCHAR(50) DEFAULT 'building_committee',
        ADD COLUMN vat_number VARCHAR(50),
        ADD COLUMN business_registration_number VARCHAR(50),
        ADD COLUMN business_name VARCHAR(255),
        ADD COLUMN business_address TEXT,
        ADD COLUMN vat_rate DECIMAL(5, 2) DEFAULT 17.00,
        ADD COLUMN vat_reporting_period VARCHAR(20) DEFAULT 'monthly',
        ADD COLUMN accounting_method VARCHAR(20) DEFAULT 'cash',
        ADD COLUMN fiscal_year_start_month INTEGER DEFAULT 1
      `);
      console.log('✓ Added business_type and related fields to committees');
    } else {
      console.log('✓ business_type column already exists, skipping...');
    }

    // Add constraints
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'check_business_type'
        ) THEN
          ALTER TABLE committees 
          ADD CONSTRAINT check_business_type 
          CHECK (business_type IN ('building_committee', 'authorized_dealer', 'exempt_dealer'));
        END IF;
      END $$;
    `);

    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'check_vat_reporting_period'
        ) THEN
          ALTER TABLE committees 
          ADD CONSTRAINT check_vat_reporting_period 
          CHECK (vat_reporting_period IN ('monthly', 'bi_monthly', 'quarterly'));
        END IF;
      END $$;
    `);

    // Step 2: Update receipts table
    console.log('Step 2: Updating receipts table...');
    
    const checkReceiptsCustomerId = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'receipts' AND column_name = 'customer_id'
    `);

    if (checkReceiptsCustomerId.rows.length === 0) {
      // Make apartment_id nullable
      await client.query(`
        ALTER TABLE receipts 
        ALTER COLUMN apartment_id DROP NOT NULL
      `);

      // Add new columns
      await client.query(`
        ALTER TABLE receipts 
        ADD COLUMN customer_id UUID,
        ADD COLUMN committee_id UUID REFERENCES committees(id) ON DELETE CASCADE,
        ADD COLUMN series_id UUID,
        ADD COLUMN document_type VARCHAR(50) DEFAULT 'receipt'
      `);
      console.log('✓ Updated receipts table');
    } else {
      console.log('✓ receipts table already updated, skipping...');
    }

    // Add constraint for document_type
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'check_document_type'
        ) THEN
          ALTER TABLE receipts 
          ADD CONSTRAINT check_document_type 
          CHECK (document_type IN ('receipt', 'invoice', 'credit_note'));
        END IF;
      END $$;
    `);

    // Step 3: Update expenses table
    console.log('Step 3: Updating expenses table...');
    
    const checkExpensesVat = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'expenses' AND column_name = 'vat_amount'
    `);

    if (checkExpensesVat.rows.length === 0) {
      await client.query(`
        ALTER TABLE expenses 
        ADD COLUMN vat_amount DECIMAL(10, 2) DEFAULT 0,
        ADD COLUMN vat_rate DECIMAL(5, 2) DEFAULT 17.00,
        ADD COLUMN supplier_tax_id VARCHAR(50),
        ADD COLUMN invoice_number VARCHAR(100)
      `);
      console.log('✓ Updated expenses table');
    } else {
      console.log('✓ expenses table already updated, skipping...');
    }

    // Step 4: Create new tables
    console.log('Step 4: Creating new tables...');

    // Document Series
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_series (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        document_type VARCHAR(50) NOT NULL,
        series_name VARCHAR(100) NOT NULL,
        prefix VARCHAR(20),
        current_number INTEGER NOT NULL DEFAULT 0,
        start_number INTEGER NOT NULL DEFAULT 1,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(committee_id, document_type, series_name),
        CHECK (document_type IN ('receipt', 'invoice', 'invoice_receipt', 'credit_note', 'business_document'))
      )
    `);

    // Customers
    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        id_number VARCHAR(50),
        tax_id VARCHAR(50),
        address TEXT,
        city VARCHAR(100),
        postal_code VARCHAR(20),
        preferred_language VARCHAR(10) DEFAULT 'he',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Invoices
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
        number INTEGER NOT NULL,
        date DATE NOT NULL,
        due_date DATE,
        amount DECIMAL(10, 2) NOT NULL,
        vat_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total_amount DECIMAL(10, 2) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'draft',
        payment_status VARCHAR(50) DEFAULT 'unpaid',
        payment_method VARCHAR(50),
        payment_date DATE,
        payment_reference VARCHAR(255),
        pdf_path VARCHAR(500),
        digital_signature TEXT,
        signature_public_key TEXT,
        signature_algorithm VARCHAR(50),
        signature_timestamp TIMESTAMP,
        tax_details JSONB,
        allocation_number VARCHAR(100),
        series_id UUID REFERENCES document_series(id) ON DELETE SET NULL,
        requires_allocation BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(committee_id, number),
        CHECK (status IN ('draft', 'sent', 'paid', 'cancelled')),
        CHECK (payment_status IN ('unpaid', 'partial', 'paid'))
      )
    `);

    // Invoice Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
        unit_price DECIMAL(10, 2) NOT NULL,
        vat_rate DECIMAL(5, 2) DEFAULT 17.00,
        vat_amount DECIMAL(10, 2) NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        sku VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // VAT Returns
    await client.query(`
      CREATE TABLE IF NOT EXISTS vat_returns (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        period_type VARCHAR(20) NOT NULL,
        period_month INTEGER,
        period_year INTEGER NOT NULL,
        period_quarter INTEGER,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        total_sales DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total_vat_collected DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total_purchases DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total_vat_paid DECIMAL(10, 2) NOT NULL DEFAULT 0,
        vat_owed DECIMAL(10, 2) NOT NULL DEFAULT 0,
        status VARCHAR(50) DEFAULT 'draft',
        submitted_date DATE,
        tax_authority_reference VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(committee_id, period_type, period_month, period_year, period_quarter),
        CHECK (period_type IN ('monthly', 'bi_monthly', 'quarterly')),
        CHECK (status IN ('draft', 'submitted', 'approved', 'rejected'))
      )
    `);

    // Allocation Numbers
    await client.query(`
      CREATE TABLE IF NOT EXISTS allocation_numbers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
        allocation_number VARCHAR(100) NOT NULL UNIQUE,
        issue_date DATE NOT NULL,
        expiry_date DATE,
        status VARCHAR(50) DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CHECK (status IN ('active', 'used', 'expired', 'cancelled'))
      )
    `);

    // Products/Services
    await client.query(`
      CREATE TABLE IF NOT EXISTS products_services (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type VARCHAR(20) NOT NULL,
        sku VARCHAR(100),
        unit_price DECIMAL(10, 2) NOT NULL,
        vat_rate DECIMAL(5, 2) DEFAULT 17.00,
        unit VARCHAR(50) DEFAULT 'unit',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CHECK (type IN ('product', 'service'))
      )
    `);

    console.log('✓ Created new tables');

    // Step 5: Create indexes
    console.log('Step 5: Creating indexes...');
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_document_series_committee ON document_series(committee_id);
      CREATE INDEX IF NOT EXISTS idx_document_series_type ON document_series(document_type);
      CREATE INDEX IF NOT EXISTS idx_customers_committee ON customers(committee_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_committee ON invoices(committee_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(committee_id, number);
      CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);
      CREATE INDEX IF NOT EXISTS idx_vat_returns_committee ON vat_returns(committee_id);
      CREATE INDEX IF NOT EXISTS idx_vat_returns_period ON vat_returns(period_year, period_month, period_quarter);
      CREATE INDEX IF NOT EXISTS idx_allocation_numbers_committee ON allocation_numbers(committee_id);
      CREATE INDEX IF NOT EXISTS idx_allocation_numbers_invoice ON allocation_numbers(invoice_id);
      CREATE INDEX IF NOT EXISTS idx_products_services_committee ON products_services(committee_id);
      CREATE INDEX IF NOT EXISTS idx_receipts_committee ON receipts(committee_id);
      CREATE INDEX IF NOT EXISTS idx_receipts_customer ON receipts(customer_id);
      CREATE INDEX IF NOT EXISTS idx_receipts_series ON receipts(series_id);
    `);
    console.log('✓ Created indexes');

    // Step 6: Create sequences
    console.log('Step 6: Creating sequences...');
    
    await client.query(`
      CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 1;
    `);
    console.log('✓ Created sequences');

    // Step 7: Create triggers
    console.log('Step 7: Creating triggers...');
    
    await client.query(`
      CREATE TRIGGER update_document_series_updated_at BEFORE UPDATE ON document_series
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_invoice_items_updated_at BEFORE UPDATE ON invoice_items
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_vat_returns_updated_at BEFORE UPDATE ON vat_returns
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_allocation_numbers_updated_at BEFORE UPDATE ON allocation_numbers
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      CREATE TRIGGER update_products_services_updated_at BEFORE UPDATE ON products_services
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);
    console.log('✓ Created triggers');

    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if called directly
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration script failed:', error);
      process.exit(1);
    });
}

export { migrate };




