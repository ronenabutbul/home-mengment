import { pool } from '../remult.config';

export interface ApartmentsByMonthsReport {
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    monthlyFee: number;
    months: Array<{
      month: number;
      year: number;
      status: 'paid' | 'unpaid' | 'partial' | 'not_applicable';
      amount: number;
    }>;
  }>;
  months: Array<{ month: number; year: number; monthName: string }>;
}

export interface OverdueReport {
  items: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    ownerName?: string;
    month: number;
    year: number;
    amount: number;
    daysOverdue: number;
  }>;
  totalOverdue: number;
}

export interface SummaryReport {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  receiptCount: number;
  expenseCount: number;
  period: {
    startDate: string;
    endDate: string;
  };
}

export interface MissingPaymentsReport {
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    ownerName?: string;
    monthlyFee: number;
    missingMonths: Array<{
      month: number;
      year: number;
      amount: number;
    }>;
    totalMissing: number;
  }>;
  totalMissing: number;
}

export interface OwnerReport {
  owner: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    idNumber?: string;
  };
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    monthlyFee: number;
    payments: Array<{
      month: number;
      year: number;
      status: 'paid' | 'unpaid' | 'partial';
      amount: number;
      paidAt?: string;
    }>;
    totalPaid: number;
    totalMissing: number;
  }>;
  totalPaid: number;
  totalMissing: number;
}

export interface BuildingReport {
  buildings: Array<{
    buildingId: string;
    buildingName: string;
    address?: string;
    apartmentCount: number;
    totalIncome: number;
    totalExpected: number;
    paymentPercentage: number;
    totalMissing: number;
  }>;
  totalIncome: number;
  totalExpected: number;
  overallPaymentPercentage: number;
  month: number;
  year: number;
}

export interface CashflowReport {
  items: Array<{
    date: string;
    income: number;
    expenses: number;
    balance: number;
    cumulativeBalance: number;
  }>;
  totalIncome: number;
  totalExpenses: number;
  finalBalance: number;
}

export class ReportsService {
  /**
   * Get apartments by months report
   */
  async getApartmentsByMonthsReport(
    committeeId: string,
    year: number,
    startMonth?: number,
    endMonth?: number
  ): Promise<ApartmentsByMonthsReport> {
    const startM = startMonth || 1;
    const endM = endMonth || 12;

    // Get all apartments for this committee
    const apartmentsResult = await pool.query(
      `SELECT 
        a.id as apartment_id,
        a.number as apartment_number,
        a.monthly_fee,
        b.name as building_name
      FROM apartments a
      JOIN buildings b ON a.building_id = b.id
      WHERE b.committee_id = $1
      ORDER BY b.name, a.number`,
      [committeeId]
    );

    const apartments: ApartmentsByMonthsReport['apartments'] = [];
    const months: Array<{ month: number; year: number; monthName: string }> = [];

    // Generate months list
    const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                       'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
    for (let m = startM; m <= endM; m++) {
      months.push({
        month: m,
        year: year,
        monthName: monthNames[m - 1]
      });
    }

    // Get all monthly payments for these apartments
    const apartmentIds = apartmentsResult.rows.map((r: any) => r.apartment_id);
    let paymentsMap: { [key: string]: any } = {};

    if (apartmentIds.length > 0) {
      const paymentsResult = await pool.query(
        `SELECT 
          apartment_id, month, year, status, amount
        FROM apartment_monthly_payments
        WHERE apartment_id = ANY($1::uuid[])
          AND year = $2
          AND month >= $3
          AND month <= $4`,
        [apartmentIds, year, startM, endM]
      );

      paymentsResult.rows.forEach((row: any) => {
        const key = `${row.apartment_id}_${row.year}_${row.month}`;
        paymentsMap[key] = {
          status: row.status,
          amount: parseFloat(row.amount) || 0
        };
      });
    }

    // Build apartments data
    for (const apt of apartmentsResult.rows) {
      const monthlyFee = parseFloat(apt.monthly_fee) || 0;
      const apartmentMonths = months.map(m => {
        const key = `${apt.apartment_id}_${m.year}_${m.month}`;
        const payment = paymentsMap[key];
        
        if (payment) {
          return {
            month: m.month,
            year: m.year,
            status: payment.status as 'paid' | 'unpaid' | 'partial',
            amount: payment.amount
          };
        } else {
          return {
            month: m.month,
            year: m.year,
            status: 'not_applicable' as const,
            amount: 0
          };
        }
      });

      apartments.push({
        apartmentId: apt.apartment_id,
        apartmentNumber: apt.apartment_number,
        buildingName: apt.building_name,
        monthlyFee: monthlyFee,
        months: apartmentMonths
      });
    }

    return { apartments, months };
  }

  /**
   * Get overdue payments report
   */
  async getOverdueReport(committeeId: string): Promise<OverdueReport> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentMonthKey = currentYear * 12 + currentMonth;

    const result = await pool.query(
      `SELECT 
        a.id as apartment_id,
        a.number as apartment_number,
        a.monthly_fee,
        b.name as building_name,
        o.name as owner_name,
        amp.month,
        amp.year,
        amp.amount,
        (amp.year * 12 + amp.month) as month_key
      FROM apartments a
      JOIN buildings b ON a.building_id = b.id
      LEFT JOIN owners o ON a.owner_id = o.id
      JOIN apartment_monthly_payments amp ON a.id = amp.apartment_id
      WHERE b.committee_id = $1
        AND amp.status IN ('unpaid', 'partial')
        AND (amp.year * 12 + amp.month) < $2
      ORDER BY amp.year DESC, amp.month DESC, b.name, a.number`,
      [committeeId, currentMonthKey]
    );

    const items: OverdueReport['items'] = [];
    let totalOverdue = 0;

    for (const row of result.rows) {
      const monthKey = row.month_key;
      const daysOverdue = Math.max(0, (currentMonthKey - monthKey) * 30); // Approximate
      const amount = parseFloat(row.amount) || parseFloat(row.monthly_fee) || 0;
      totalOverdue += amount;

      items.push({
        apartmentId: row.apartment_id,
        apartmentNumber: row.apartment_number,
        buildingName: row.building_name,
        ownerName: row.owner_name,
        month: row.month,
        year: row.year,
        amount: amount,
        daysOverdue: daysOverdue
      });
    }

    return { items, totalOverdue };
  }

  /**
   * Get summary report
   */
  async getSummaryReport(
    committeeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<SummaryReport> {
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    // Get total income from receipts
    const incomeResult = await pool.query(
      `SELECT 
        COALESCE(SUM(r.amount), 0) as total_income,
        COUNT(r.id) as receipt_count
      FROM receipts r
      JOIN apartments a ON r.apartment_id = a.id
      JOIN buildings b ON a.building_id = b.id
      WHERE b.committee_id = $1
        AND r.date >= $2
        AND r.date <= $3`,
      [committeeId, startDateStr, endDateStr]
    );

    // Get total expenses
    const expenseResult = await pool.query(
      `SELECT 
        COALESCE(SUM(e.amount), 0) as total_expenses,
        COUNT(e.id) as expense_count
      FROM expenses e
      WHERE e.committee_id = $1
        AND e.date >= $2
        AND e.date <= $3`,
      [committeeId, startDateStr, endDateStr]
    );

    const totalIncome = parseFloat(incomeResult.rows[0].total_income) || 0;
    const totalExpenses = parseFloat(expenseResult.rows[0].total_expenses) || 0;
    const balance = totalIncome - totalExpenses;
    const receiptCount = parseInt(incomeResult.rows[0].receipt_count) || 0;
    const expenseCount = parseInt(expenseResult.rows[0].expense_count) || 0;

    return {
      totalIncome,
      totalExpenses,
      balance,
      receiptCount,
      expenseCount,
      period: {
        startDate: startDateStr,
        endDate: endDateStr
      }
    };
  }

  /**
   * Get missing payments report
   */
  async getMissingPaymentsReport(committeeId: string): Promise<MissingPaymentsReport> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Get committee info to determine start date
    const committeeResult = await pool.query(
      `SELECT created_at, retroactive_months FROM committees WHERE id = $1`,
      [committeeId]
    );
    
    let startDate: Date;
    if (committeeResult.rows.length > 0) {
      const committeeCreated = new Date(committeeResult.rows[0].created_at);
      const retroactiveMonths = committeeResult.rows[0].retroactive_months 
        ? parseInt(String(committeeResult.rows[0].retroactive_months)) 
        : null;
      
      if (retroactiveMonths) {
        const monthsAgo = new Date(now);
        monthsAgo.setMonth(monthsAgo.getMonth() - retroactiveMonths);
        startDate = monthsAgo < committeeCreated ? monthsAgo : committeeCreated;
      } else {
        startDate = committeeCreated;
      }
    } else {
      startDate = new Date(now.getFullYear(), 0, 1); // Start of current year
    }

    // Get all apartments with their monthly fees
    const apartmentsResult = await pool.query(
      `SELECT 
        a.id as apartment_id,
        a.number as apartment_number,
        a.monthly_fee,
        b.name as building_name,
        o.name as owner_name
      FROM apartments a
      JOIN buildings b ON a.building_id = b.id
      LEFT JOIN owners o ON a.owner_id = o.id
      WHERE b.committee_id = $1
      ORDER BY b.name, a.number`,
      [committeeId]
    );

    const apartments: MissingPaymentsReport['apartments'] = [];
    let totalMissing = 0;

    // Generate list of months to check (from startDate to current month)
    const monthsToCheck: Array<{ month: number; year: number }> = [];
    const checkDate = new Date(startDate);
    while (checkDate <= now) {
      monthsToCheck.push({
        month: checkDate.getMonth() + 1,
        year: checkDate.getFullYear()
      });
      checkDate.setMonth(checkDate.getMonth() + 1);
    }

    for (const apt of apartmentsResult.rows) {
      const monthlyFee = parseFloat(apt.monthly_fee) || 0;
      
      // Get all paid months for this apartment
      const paidResult = await pool.query(
        `SELECT month, year, status, amount
        FROM apartment_monthly_payments
        WHERE apartment_id = $1
        ORDER BY year, month`,
        [apt.apartment_id]
      );

      // Create a set of paid months
      const paidMonths = new Set<string>();
      paidResult.rows.forEach((row: any) => {
        if (row.status === 'paid') {
          paidMonths.add(`${row.year}-${row.month}`);
        }
      });

      // Find missing months (months that should exist but are not paid)
      const missingMonths: Array<{ month: number; year: number; amount: number }> = [];
      
      for (const checkMonth of monthsToCheck) {
        const monthKey = `${checkMonth.year}-${checkMonth.month}`;
        if (!paidMonths.has(monthKey)) {
          // Check if there's an unpaid/partial record for this month
          const unpaidRecord = paidResult.rows.find(
            (r: any) => r.month === checkMonth.month && r.year === checkMonth.year && r.status !== 'paid'
          );
          
          const amount = unpaidRecord 
            ? parseFloat(unpaidRecord.amount) || monthlyFee
            : monthlyFee;
          
          missingMonths.push({
            month: checkMonth.month,
            year: checkMonth.year,
            amount: amount
          });
        }
      }

      const totalMissingForApartment = missingMonths.reduce((sum, m) => sum + m.amount, 0);
      totalMissing += totalMissingForApartment;

      apartments.push({
        apartmentId: apt.apartment_id,
        apartmentNumber: apt.apartment_number,
        buildingName: apt.building_name,
        ownerName: apt.owner_name,
        monthlyFee: monthlyFee,
        missingMonths: missingMonths,
        totalMissing: totalMissingForApartment
      });
    }

    return { apartments, totalMissing };
  }

  /**
   * Get owner report
   */
  async getOwnerReport(committeeId: string, ownerId: string): Promise<OwnerReport> {
    // Get owner details
    const ownerResult = await pool.query(
      `SELECT id, name, email, phone, id_number
      FROM owners
      WHERE id = $1`,
      [ownerId]
    );

    if (ownerResult.rows.length === 0) {
      throw new Error('Owner not found');
    }

    const owner = ownerResult.rows[0];

    // Get all apartments for this owner
    const apartmentsResult = await pool.query(
      `SELECT 
        a.id as apartment_id,
        a.number as apartment_number,
        a.monthly_fee,
        b.name as building_name
      FROM apartments a
      JOIN buildings b ON a.building_id = b.id
      WHERE a.owner_id = $1
        AND b.committee_id = $2
      ORDER BY b.name, a.number`,
      [ownerId, committeeId]
    );

    const apartments: OwnerReport['apartments'] = [];
    let totalPaid = 0;
    let totalMissing = 0;

    for (const apt of apartmentsResult.rows) {
      const monthlyFee = parseFloat(apt.monthly_fee) || 0;

      // Get all monthly payments
      const paymentsResult = await pool.query(
        `SELECT month, year, status, amount, paid_at
        FROM apartment_monthly_payments
        WHERE apartment_id = $1
        ORDER BY year DESC, month DESC`,
        [apt.apartment_id]
      );

      const payments = paymentsResult.rows.map((row: any) => ({
        month: row.month,
        year: row.year,
        status: row.status as 'paid' | 'unpaid' | 'partial',
        amount: parseFloat(row.amount) || monthlyFee,
        paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : undefined
      }));

      const apartmentTotalPaid = payments
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + p.amount, 0);
      const apartmentTotalMissing = payments
        .filter(p => p.status === 'unpaid' || p.status === 'partial')
        .reduce((sum, p) => sum + p.amount, 0);

      totalPaid += apartmentTotalPaid;
      totalMissing += apartmentTotalMissing;

      apartments.push({
        apartmentId: apt.apartment_id,
        apartmentNumber: apt.apartment_number,
        buildingName: apt.building_name,
        monthlyFee: monthlyFee,
        payments: payments,
        totalPaid: apartmentTotalPaid,
        totalMissing: apartmentTotalMissing
      });
    }

    return {
      owner: {
        id: owner.id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        idNumber: owner.id_number
      },
      apartments,
      totalPaid,
      totalMissing
    };
  }

  /**
   * Get building report
   */
  async getBuildingReport(committeeId: string, month?: number, year?: number): Promise<BuildingReport> {
    // Get all buildings
    const buildingsResult = await pool.query(
      `SELECT 
        b.id as building_id,
        b.name as building_name,
        b.address,
        COUNT(DISTINCT a.id) as apartment_count
      FROM buildings b
      LEFT JOIN apartments a ON b.id = a.building_id
      WHERE b.committee_id = $1
      GROUP BY b.id, b.name, b.address
      ORDER BY b.name`,
      [committeeId]
    );

    // Default to current month if not provided
    const reportMonth = month || new Date().getMonth() + 1;
    const reportYear = year || new Date().getFullYear();

    const buildings: BuildingReport['buildings'] = [];
    let totalIncome = 0;
    let totalExpected = 0;
    let totalPaidApartments = 0;
    let totalApartments = 0;

    for (const bld of buildingsResult.rows) {
      const apartmentCount = parseInt(bld.apartment_count) || 0;
      totalApartments += apartmentCount;

      // Get total monthly fee for all apartments in this building
      const expectedResult = await pool.query(
        `SELECT 
          COALESCE(SUM(a.monthly_fee), 0) as total_monthly_fee
        FROM apartments a
        WHERE a.building_id = $1`,
        [bld.building_id]
      );

      const totalMonthlyFee = parseFloat(expectedResult.rows[0].total_monthly_fee) || 0;
      const buildingExpected = totalMonthlyFee; // Expected for the selected month

      // Get apartments that paid for the selected month
      const paidApartmentsResult = await pool.query(
        `SELECT 
          COUNT(DISTINCT amp.apartment_id) as paid_count,
          COALESCE(SUM(amp.amount), 0) as total_income
        FROM apartment_monthly_payments amp
        JOIN apartments a ON amp.apartment_id = a.id
        WHERE a.building_id = $1
          AND amp.month = $2
          AND amp.year = $3
          AND amp.status = 'paid'`,
        [bld.building_id, reportMonth, reportYear]
      );

      const paidCount = parseInt(paidApartmentsResult.rows[0].paid_count) || 0;
      const buildingIncome = parseFloat(paidApartmentsResult.rows[0].total_income) || 0;
      totalPaidApartments += paidCount;

      // Calculate payment percentage: (paid apartments / total apartments) * 100
      const paymentPercentage = apartmentCount > 0 
        ? (paidCount / apartmentCount) * 100 
        : 0;

      // Get missing payments for the selected month
      const missingResult = await pool.query(
        `SELECT 
          COUNT(DISTINCT amp.apartment_id) as unpaid_count,
          COALESCE(SUM(amp.amount), 0) as total_missing
        FROM apartment_monthly_payments amp
        JOIN apartments a ON amp.apartment_id = a.id
        WHERE a.building_id = $1
          AND amp.month = $2
          AND amp.year = $3
          AND amp.status IN ('unpaid', 'partial')`,
        [bld.building_id, reportMonth, reportYear]
      );
      const buildingMissing = parseFloat(missingResult.rows[0].total_missing) || 0;

      totalIncome += buildingIncome;
      totalExpected += buildingExpected;

      buildings.push({
        buildingId: bld.building_id,
        buildingName: bld.building_name,
        address: bld.address,
        apartmentCount: apartmentCount,
        totalIncome: buildingIncome,
        totalExpected: buildingExpected,
        paymentPercentage: paymentPercentage,
        totalMissing: buildingMissing
      });
    }

    // Overall payment percentage: (total paid apartments / total apartments) * 100
    const overallPaymentPercentage = totalApartments > 0 
      ? (totalPaidApartments / totalApartments) * 100 
      : 0;

    return {
      buildings,
      totalIncome,
      totalExpected,
      overallPaymentPercentage,
      month: reportMonth,
      year: reportYear
    };
  }

  /**
   * Get cashflow report
   */
  async getCashflowReport(
    committeeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<CashflowReport> {
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    // Get all receipts (income) grouped by date
    const incomeResult = await pool.query(
      `SELECT 
        r.date,
        COALESCE(SUM(r.amount), 0) as daily_income
      FROM receipts r
      JOIN apartments a ON r.apartment_id = a.id
      JOIN buildings b ON a.building_id = b.id
      WHERE b.committee_id = $1
        AND r.date >= $2
        AND r.date <= $3
      GROUP BY r.date
      ORDER BY r.date`,
      [committeeId, startDateStr, endDateStr]
    );

    // Get all expenses grouped by date
    const expenseResult = await pool.query(
      `SELECT 
        e.date,
        COALESCE(SUM(e.amount), 0) as daily_expenses
      FROM expenses e
      WHERE e.committee_id = $1
        AND e.date >= $2
        AND e.date <= $3
      GROUP BY e.date
      ORDER BY e.date`,
      [committeeId, startDateStr, endDateStr]
    );

    // Combine into a map by date
    const dailyData: { [key: string]: { income: number; expenses: number } } = {};

    incomeResult.rows.forEach((row: any) => {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dailyData[dateStr]) {
        dailyData[dateStr] = { income: 0, expenses: 0 };
      }
      dailyData[dateStr].income = parseFloat(row.daily_income) || 0;
    });

    expenseResult.rows.forEach((row: any) => {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dailyData[dateStr]) {
        dailyData[dateStr] = { income: 0, expenses: 0 };
      }
      dailyData[dateStr].expenses = parseFloat(row.daily_expenses) || 0;
    });

    // Convert to array and calculate cumulative balance
    const items: CashflowReport['items'] = [];
    let cumulativeBalance = 0;
    let totalIncome = 0;
    let totalExpenses = 0;

    const sortedDates = Object.keys(dailyData).sort();
    for (const dateStr of sortedDates) {
      const data = dailyData[dateStr];
      const balance = data.income - data.expenses;
      cumulativeBalance += balance;
      totalIncome += data.income;
      totalExpenses += data.expenses;

      items.push({
        date: dateStr,
        income: data.income,
        expenses: data.expenses,
        balance: balance,
        cumulativeBalance: cumulativeBalance
      });
    }

    return {
      items,
      totalIncome,
      totalExpenses,
      finalBalance: cumulativeBalance
    };
  }
}

export const reportsService = new ReportsService();

