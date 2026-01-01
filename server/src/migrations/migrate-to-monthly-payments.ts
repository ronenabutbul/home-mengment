import { pool } from '../remult.config';

/**
 * Migration script to migrate existing receipt data to apartment_monthly_payments table
 * This script reads all receipts and creates monthly payment records based on:
 * 1. payment_periods (new format - JSONB array)
 * 2. period_month + period_year (old format)
 */
export async function migrateToMonthlyPayments(): Promise<void> {
  console.log('Starting migration to apartment_monthly_payments...');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get all receipts that have payment information
    const receiptsResult = await client.query(
      `SELECT id, apartment_id, payment_periods, period_month, period_year, amount, date
       FROM receipts
       WHERE (payment_periods IS NOT NULL AND payment_periods != 'null'::jsonb)
          OR (period_month IS NOT NULL AND period_year IS NOT NULL)
       ORDER BY date ASC`
    );

    console.log(`Found ${receiptsResult.rows.length} receipts to migrate`);

    let migratedCount = 0;
    let skippedCount = 0;

    for (const receipt of receiptsResult.rows) {
      const apartmentId = receipt.apartment_id;
      const receiptId = receipt.id;
      const receiptAmount = parseFloat(receipt.amount) || 0;
      const receiptDate = receipt.date;

      // Get apartment monthly_fee
      const apartmentResult = await client.query(
        'SELECT monthly_fee FROM apartments WHERE id = $1',
        [apartmentId]
      );

      if (apartmentResult.rows.length === 0) {
        console.warn(`Apartment ${apartmentId} not found for receipt ${receiptId}, skipping...`);
        skippedCount++;
        continue;
      }

      const monthlyFee = parseFloat(apartmentResult.rows[0].monthly_fee) || receiptAmount;

      // Process payment_periods (new format)
      if (receipt.payment_periods) {
        try {
          const periods = typeof receipt.payment_periods === 'string' 
            ? JSON.parse(receipt.payment_periods) 
            : receipt.payment_periods;

          if (Array.isArray(periods)) {
            for (const period of periods) {
              if (period && period.month && period.year) {
                await migrateMonth(
                  client,
                  apartmentId,
                  period.month,
                  period.year,
                  receiptId,
                  monthlyFee,
                  receiptDate
                );
                migratedCount++;
              }
            }
          }
        } catch (error) {
          console.error(`Error parsing payment_periods for receipt ${receiptId}:`, error);
        }
      }

      // Process period_month + period_year (old format)
      if (receipt.period_month && receipt.period_year) {
        await migrateMonth(
          client,
          apartmentId,
          receipt.period_month,
          receipt.period_year,
          receiptId,
          monthlyFee,
          receiptDate
        );
        migratedCount++;
      }
    }

    await client.query('COMMIT');
    console.log(`Migration completed: ${migratedCount} months migrated, ${skippedCount} receipts skipped`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Helper function to migrate a single month
 */
async function migrateMonth(
  client: any,
  apartmentId: string,
  month: number,
  year: number,
  receiptId: string,
  amount: number,
  paidAt: Date
): Promise<void> {
  // Check if record already exists
  const existingResult = await client.query(
    `SELECT id FROM apartment_monthly_payments 
     WHERE apartment_id = $1 AND month = $2 AND year = $3`,
    [apartmentId, month, year]
  );

  if (existingResult.rows.length > 0) {
    // Update existing record
    await client.query(
      `UPDATE apartment_monthly_payments 
       SET status = 'paid', 
           receipt_id = $1, 
           amount = $2, 
           paid_at = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE apartment_id = $3 AND month = $5 AND year = $6`,
      [receiptId, amount, apartmentId, paidAt, month, year]
    );
  } else {
    // Create new record
    await client.query(
      `INSERT INTO apartment_monthly_payments 
       (apartment_id, month, year, amount, receipt_id, status, paid_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'paid', $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [apartmentId, month, year, amount, receiptId, paidAt]
    );
  }
}

/**
 * Initialize unpaid months for all apartments
 * This creates records for all months from apartment creation to current month
 */
export async function initializeUnpaidMonths(): Promise<void> {
  console.log('Initializing unpaid months for all apartments...');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get all apartments
    const apartmentsResult = await client.query(
      'SELECT id, monthly_fee, created_at FROM apartments'
    );

    console.log(`Found ${apartmentsResult.rows.length} apartments to initialize`);

    for (const apartment of apartmentsResult.rows) {
      const apartmentId = apartment.id;
      const monthlyFee = parseFloat(apartment.monthly_fee) || 0;
      const apartmentCreated = apartment.created_at ? new Date(apartment.created_at) : new Date();

      // Get existing records
      const existingResult = await client.query(
        `SELECT month, year FROM apartment_monthly_payments WHERE apartment_id = $1`,
        [apartmentId]
      );

      const existingMonths = new Set<string>();
      existingResult.rows.forEach((row: any) => {
        existingMonths.add(`${row.year}-${row.month}`);
      });

      // Generate months from apartment creation to current month
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const startYear = apartmentCreated.getFullYear();
      const startMonth = apartmentCreated.getMonth() + 1;

      let initializedCount = 0;

      for (let year = startYear; year <= currentYear; year++) {
        const monthStart = year === startYear ? startMonth : 1;
        const monthEnd = year === currentYear ? currentMonth : 12;

        for (let month = monthStart; month <= monthEnd; month++) {
          const monthKey = `${year}-${month}`;
          if (!existingMonths.has(monthKey)) {
            await client.query(
              `INSERT INTO apartment_monthly_payments 
               (apartment_id, month, year, amount, status, created_at, updated_at)
               VALUES ($1, $2, $3, $4, 'unpaid', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
               ON CONFLICT (apartment_id, month, year) DO NOTHING`,
              [apartmentId, month, year, monthlyFee]
            );
            initializedCount++;
          }
        }
      }

      if (initializedCount > 0) {
        console.log(`Initialized ${initializedCount} months for apartment ${apartmentId}`);
      }
    }

    await client.query('COMMIT');
    console.log('Initialization completed');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Initialization failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if called directly
if (require.main === module) {
  migrateToMonthlyPayments()
    .then(() => initializeUnpaidMonths())
    .then(() => {
      console.log('All migrations completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}










