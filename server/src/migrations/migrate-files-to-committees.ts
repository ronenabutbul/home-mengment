import { fileStorageService } from '../services/file-storage.service';

async function migrate() {
  try {
    console.log('Starting migration: Migrate files to committee directories...');
    
    const result = await fileStorageService.migrateExistingFiles();
    
    console.log(`✓ Migration completed:`);
    console.log(`  - Migrated: ${result.migrated} files`);
    console.log(`  - Errors: ${result.errors} files`);
    
    if (result.errors > 0) {
      console.warn('⚠ Some files could not be migrated. Check the logs above for details.');
    }
  } catch (error: any) {
    console.error('Migration failed:', error);
    throw error;
  }
}

// Run migration if called directly
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('File migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('File migration script failed:', error);
      process.exit(1);
    });
}

export { migrate };




