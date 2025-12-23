import { pool } from '../remult.config';
import { ApartmentMonthlyPayment } from '../entities/ApartmentMonthlyPayment';

export interface UnpaidMonth {
  month: number;
  year: number;
  amount: number;
}

export class MonthlyPaymentService {
  /**
   * Get unpaid months for an apartment
   */
  async getUnpaidMonths(apartmentId: string): Promise<UnpaidMonth[]> {
    // First, get apartment details and committee info
    const apartmentResult = await pool.query(
      `SELECT 
         a.monthly_fee, 
         a.created_at, 
         b.committee_id, 
         c.retroactive_months, 
         c.created_at as committee_created_at,
         c.id as committee_id
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       JOIN committees c ON b.committee_id = c.id
       WHERE a.id = $1`,
      [apartmentId]
    );
    
    console.log('getUnpaidMonths - Raw DB result:', {
      apartmentId,
      rowCount: apartmentResult.rows.length,
      rawData: apartmentResult.rows[0] ? {
        monthly_fee: apartmentResult.rows[0].monthly_fee,
        retroactive_months: apartmentResult.rows[0].retroactive_months,
        retroactive_months_type: typeof apartmentResult.rows[0].retroactive_months,
        committee_id: apartmentResult.rows[0].committee_id,
        committee_created_at: apartmentResult.rows[0].committee_created_at
      } : null
    });

    if (apartmentResult.rows.length === 0) {
      throw new Error('Apartment not found');
    }

    const monthlyFee = parseFloat(apartmentResult.rows[0].monthly_fee) || 0;
    // Parse retroactiveMonths - handle both string and number types from DB
    let retroactiveMonths: number | null = null;
    const retroactiveMonthsRaw = apartmentResult.rows[0].retroactive_months;
    if (retroactiveMonthsRaw !== null && retroactiveMonthsRaw !== undefined) {
      if (typeof retroactiveMonthsRaw === 'string') {
        retroactiveMonths = parseInt(retroactiveMonthsRaw) || null;
      } else if (typeof retroactiveMonthsRaw === 'number') {
        retroactiveMonths = retroactiveMonthsRaw;
      } else {
        retroactiveMonths = parseInt(String(retroactiveMonthsRaw)) || null;
      }
    }
    const committeeCreated = apartmentResult.rows[0].committee_created_at 
      ? new Date(apartmentResult.rows[0].committee_created_at) 
      : new Date();

    console.log('getUnpaidMonths - Input:', {
      apartmentId,
      monthlyFee,
      retroactiveMonths,
      retroactiveMonthsRaw,
      retroactiveMonthsType: typeof retroactiveMonthsRaw,
      committeeCreated: committeeCreated.toISOString()
    });

    // Calculate start date based on retroactive_months setting
    const now = new Date();
    let startDate: Date;
    
    if (retroactiveMonths === null || retroactiveMonths === undefined) {
      // No limit - use committee creation date
      startDate = committeeCreated;
      console.log('getUnpaidMonths - No retroactive limit, using committee created date:', startDate.toISOString());
    } else {
      // Calculate date X months ago
      const monthsAgo = new Date(now);
      monthsAgo.setMonth(monthsAgo.getMonth() - retroactiveMonths);
      // Use the earlier of committee creation date or months ago (to show more months)
      // This allows retroactive payments even if committee was created recently
      startDate = monthsAgo < committeeCreated ? monthsAgo : committeeCreated;
      console.log('getUnpaidMonths - Retroactive months:', retroactiveMonths, 'monthsAgo:', monthsAgo.toISOString(), 'committeeCreated:', committeeCreated.toISOString(), 'startDate:', startDate.toISOString());
    }

    // Get all paid months from apartment_monthly_payments
    const paidMonthsResult = await pool.query(
      `SELECT month, year 
       FROM apartment_monthly_payments 
       WHERE apartment_id = $1 AND status = 'paid'`,
      [apartmentId]
    );

    const paidMonths = new Set<string>();
    paidMonthsResult.rows.forEach((row: any) => {
      paidMonths.add(`${row.year}-${row.month}`);
    });

    // Generate list of all months from startDate to current month
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth() + 1;

    console.log('getUnpaidMonths - Date calculation:', {
      now: now.toISOString(),
      currentYear,
      currentMonth,
      startDate: startDate.toISOString(),
      startYear,
      startMonth,
      paidMonthsCount: paidMonths.size,
      paidMonths: Array.from(paidMonths).slice(0, 10) // Show first 10
    });

    const unpaidMonths: UnpaidMonth[] = [];

    for (let year = startYear; year <= currentYear; year++) {
      const monthStart = year === startYear ? startMonth : 1;
      const monthEnd = year === currentYear ? currentMonth : 12;

      for (let month = monthStart; month <= monthEnd; month++) {
        const monthKey = `${year}-${month}`;
        if (!paidMonths.has(monthKey)) {
          unpaidMonths.push({ month, year, amount: monthlyFee });
        }
      }
    }

    console.log('getUnpaidMonths - Generated months:', {
      totalGenerated: unpaidMonths.length,
      firstFew: unpaidMonths.slice(0, 5).map(m => `${m.month}/${m.year}`),
      lastFew: unpaidMonths.slice(-5).map(m => `${m.month}/${m.year}`)
    });

    // Sort by year and month (newest first)
    unpaidMonths.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return b.month - a.month;
    });

    console.log('getUnpaidMonths - Result:', {
      apartmentId,
      totalUnpaidMonths: unpaidMonths.length,
      startDate: startDate.toISOString(),
      currentDate: now.toISOString(),
      paidMonthsCount: paidMonths.size,
      unpaidMonths: unpaidMonths.slice(0, 5).map(m => `${m.month}/${m.year}`) // Show first 5
    });

    return unpaidMonths;
  }

  /**
   * Mark months as paid when a receipt is created
   */
  async markMonthsAsPaid(
    apartmentId: string,
    months: Array<{ month: number; year: number }>,
    receiptId: string,
    amount: number
  ): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const { month, year } of months) {
        // Check if record exists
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
                 paid_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE apartment_id = $3 AND month = $4 AND year = $5`,
            [receiptId, amount, apartmentId, month, year]
          );
        } else {
          // Create new record
          await client.query(
            `INSERT INTO apartment_monthly_payments 
             (apartment_id, month, year, amount, receipt_id, status, paid_at, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, 'paid', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [apartmentId, month, year, amount, receiptId]
          );
        }
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Initialize monthly payments for an apartment
   * Uses retroactive_months setting from committee if available
   */
  async initializeMonthlyPayments(apartmentId: string, startDate?: Date): Promise<void> {
    // Get apartment details and committee info
    const apartmentResult = await pool.query(
      `SELECT a.monthly_fee, a.created_at, b.committee_id, c.retroactive_months, c.created_at as committee_created_at
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       JOIN committees c ON b.committee_id = c.id
       WHERE a.id = $1`,
      [apartmentId]
    );

    if (apartmentResult.rows.length === 0) {
      throw new Error('Apartment not found');
    }

    const monthlyFee = parseFloat(apartmentResult.rows[0].monthly_fee) || 0;
    const retroactiveMonths = apartmentResult.rows[0].retroactive_months;
    const committeeCreated = apartmentResult.rows[0].committee_created_at 
      ? new Date(apartmentResult.rows[0].committee_created_at) 
      : new Date();

    // Calculate start date based on retroactive_months setting (same logic as getUnpaidMonths)
    const now = new Date();
    let calculatedStartDate: Date;
    
    if (startDate) {
      // If startDate is explicitly provided, use it
      calculatedStartDate = startDate;
    } else if (retroactiveMonths === null || retroactiveMonths === undefined) {
      // No limit - use committee creation date
      calculatedStartDate = committeeCreated;
    } else {
      // Calculate date X months ago
      const monthsAgo = new Date(now);
      monthsAgo.setMonth(monthsAgo.getMonth() - retroactiveMonths);
      // Use the earlier of committee creation date or months ago (to show more months)
      // This allows retroactive payments even if committee was created recently
      calculatedStartDate = monthsAgo < committeeCreated ? monthsAgo : committeeCreated;
    }

    // Get existing records to avoid duplicates
    const existingResult = await pool.query(
      `SELECT month, year 
       FROM apartment_monthly_payments 
       WHERE apartment_id = $1`,
      [apartmentId]
    );

    const existingMonths = new Set<string>();
    existingResult.rows.forEach((row: any) => {
      existingMonths.add(`${row.year}-${row.month}`);
    });

    // Generate months from calculated start date to current month
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const startYear = calculatedStartDate.getFullYear();
    const startMonth = calculatedStartDate.getMonth() + 1;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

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
          }
        }
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get all monthly payments for an apartment
   */
  async getMonthlyPayments(apartmentId: string): Promise<any[]> {
    const result = await pool.query(
      `SELECT * FROM apartment_monthly_payments 
       WHERE apartment_id = $1 
       ORDER BY year DESC, month DESC`,
      [apartmentId]
    );

    return result.rows.map((row: any) => ({
      id: row.id,
      apartmentId: row.apartment_id,
      month: row.month,
      year: row.year,
      amount: parseFloat(row.amount),
      receiptId: row.receipt_id,
      status: row.status,
      paidAt: row.paid_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }
}

export const monthlyPaymentService = new MonthlyPaymentService();

