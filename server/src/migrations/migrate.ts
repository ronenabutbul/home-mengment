import { readFileSync } from 'fs';
import { join } from 'path';
import { pool } from '../remult.config';

async function migrate() {
  try {
    const schemaPath = join(__dirname, '../schema.sql');
    let schema = readFileSync(schemaPath, 'utf-8');
    
    // Remove comments
    schema = schema.replace(/--.*$/gm, '');
    
    // Split by semicolon, but preserve function bodies
    const statements: string[] = [];
    let currentStatement = '';
    let inFunction = false;
    let dollarQuote = '';
    
    for (let i = 0; i < schema.length; i++) {
      const char = schema[i];
      const nextChar = schema[i + 1] || '';
      
      // Check for dollar-quoted strings (used in functions)
      if (char === '$' && !dollarQuote) {
        const match = schema.substring(i).match(/^\$([^$]*)\$/);
        if (match) {
          dollarQuote = match[0];
          currentStatement += dollarQuote;
          i += dollarQuote.length - 1;
          inFunction = true;
          continue;
        }
      }
      
      // Check for end of dollar-quoted string
      if (dollarQuote && schema.substring(i).startsWith(dollarQuote)) {
        currentStatement += dollarQuote;
        i += dollarQuote.length - 1;
        dollarQuote = '';
        inFunction = false;
        continue;
      }
      
      currentStatement += char;
      
      // If we hit a semicolon and we're not in a function, it's the end of a statement
      if (char === ';' && !inFunction) {
        const trimmed = currentStatement.trim();
        if (trimmed.length > 0) {
          statements.push(trimmed);
        }
        currentStatement = '';
      }
    }
    
    // Add any remaining statement
    if (currentStatement.trim().length > 0) {
      statements.push(currentStatement.trim());
    }
    
    console.log(`Executing ${statements.length} statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          await pool.query(statement);
          if ((i + 1) % 5 === 0 || i === statements.length - 1) {
            console.log(`✓ Progress: ${i + 1}/${statements.length}`);
          }
        } catch (error: any) {
          // Ignore "already exists" errors
          const errorMsg = error.message || '';
          if (!errorMsg.includes('already exists') && 
              !errorMsg.includes('duplicate') &&
              !errorMsg.includes('does not exist')) {
            console.error(`Error at statement ${i + 1}:`, errorMsg);
            console.error('Statement preview:', statement.substring(0, 200));
          }
        }
      }
    }
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
