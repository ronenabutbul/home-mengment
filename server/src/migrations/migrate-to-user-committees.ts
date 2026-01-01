import { pool } from '../remult.config';

/**
 * Migration: Create user_committees table and migrate existing data
 * 
 * This migration:
 * 1. Creates the user_committees table if it doesn't exist
 * 2. Migrates existing user-committee relationships from users.committee_id
 * 3. Creates indexes for better performance
 */
export async function migrateToUserCommittees() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    console.log('Creating user_committees table...');
    
    // Create table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_committees (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
        role VARCHAR(50) NOT NULL DEFAULT 'CommitteeMember',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, committee_id),
        CHECK (role IN ('CommitteeMember', 'Treasurer', 'Owner'))
      )
    `);

    console.log('Creating indexes...');
    
    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_committees_user_id ON user_committees(user_id)
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_committees_committee_id ON user_committees(committee_id)
    `);

    console.log('Creating trigger for updated_at...');
    
    // Create trigger function if it doesn't exist
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    // Create trigger
    await client.query(`
      DROP TRIGGER IF EXISTS update_user_committees_updated_at ON user_committees;
      CREATE TRIGGER update_user_committees_updated_at 
        BEFORE UPDATE ON user_committees
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);

    console.log('Migrating existing user-committee relationships...');
    
    // Migrate existing data: users with committee_id -> user_committees
    const result = await client.query(`
      INSERT INTO user_committees (user_id, committee_id, role, is_active, created_at, updated_at)
      SELECT 
        u.id as user_id,
        u.committee_id as committee_id,
        CASE 
          WHEN u.role = 'Treasurer' THEN 'Treasurer'
          WHEN u.role = 'Owner' THEN 'Owner'
          ELSE 'CommitteeMember'
        END as role,
        u.is_active as is_active,
        u.created_at as created_at,
        u.updated_at as updated_at
      FROM users u
      WHERE u.committee_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM user_committees uc 
          WHERE uc.user_id = u.id AND uc.committee_id = u.committee_id
        )
      ON CONFLICT (user_id, committee_id) DO NOTHING
    `);

    console.log(`Migrated ${result.rowCount} user-committee relationships`);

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
  migrateToUserCommittees()
    .then(() => {
      console.log('Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration script failed:', error);
      process.exit(1);
    });
}




