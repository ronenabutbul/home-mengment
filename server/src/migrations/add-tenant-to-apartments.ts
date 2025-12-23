import { pool } from '../remult.config';

async function migrate() {
  try {
    console.log('Starting migration: Add tenant_id to apartments...');

    // Check if tenant_id column already exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'apartments' AND column_name = 'tenant_id'
    `);

    if (checkColumn.rows.length > 0) {
      console.log('Column tenant_id already exists. Skipping migration.');
      return;
    }

    // Step 1: Add tenant_id column (nullable first)
    console.log('Step 1: Adding tenant_id column...');
    await pool.query(`
      ALTER TABLE apartments 
      ADD COLUMN tenant_id UUID REFERENCES owners(id) ON DELETE SET NULL
    `);
    console.log('✓ Column tenant_id added');

    // Step 2: Update all existing apartments: tenant_id = owner_id
    console.log('Step 2: Updating existing apartments (tenant_id = owner_id)...');
    const updateResult = await pool.query(`
      UPDATE apartments 
      SET tenant_id = owner_id 
      WHERE tenant_id IS NULL AND owner_id IS NOT NULL
    `);
    console.log(`✓ Updated ${updateResult.rowCount} apartments`);

    // Step 3: Add NOT NULL constraint
    console.log('Step 3: Adding NOT NULL constraint...');
    await pool.query(`
      ALTER TABLE apartments 
      ALTER COLUMN tenant_id SET NOT NULL
    `);
    console.log('✓ NOT NULL constraint added');

    // Step 4: Create index
    console.log('Step 4: Creating index...');
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_apartments_tenant ON apartments(tenant_id)
    `);
    console.log('✓ Index created');

    console.log('Migration completed successfully!');
  } catch (error: any) {
    console.error('Migration failed:', error);
    throw error;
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

