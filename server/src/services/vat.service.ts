import { remult } from 'remult';
import { VATReturn, VATReturnStatus } from '../entities/VATReturn';
import { Invoice, InvoiceStatus } from '../entities/Invoice';
import { Expense } from '../entities/Expense';
import { Committee, BusinessType } from '../entities/Committee';
import { pool } from '../remult.config';

export class VATService {
  private vatReturnRepo = remult.repo(VATReturn);
  private invoiceRepo = remult.repo(Invoice);
  private expenseRepo = remult.repo(Expense);

  async generateVATReturn(committeeId: string, period: {
    type: 'monthly' | 'bi_monthly' | 'quarterly';
    month?: number;
    year: number;
    quarter?: number;
  }): Promise<VATReturn> {
    const committee = await remult.repo(Committee).findId(committeeId);
    
    if (committee.businessType !== BusinessType.AuthorizedDealer) {
      throw new Error('VAT returns can only be generated for authorized dealers');
    }

    // Calculate date range
    const { startDate, endDate } = this.calculatePeriodDates(period);

    // Get all invoices in period
    const invoices = await this.invoiceRepo.find({
      where: {
        committeeId: committeeId,
        date: { $gte: startDate, $lte: endDate },
        status: { $ne: InvoiceStatus.Cancelled }
      }
    });

    // Get all expenses in period
    const expenses = await this.expenseRepo.find({
      where: {
        committeeId: committeeId,
        date: { $gte: startDate, $lte: endDate }
      }
    });

    // Calculate totals
    const totalSales = invoices.reduce((sum, inv) => sum + inv.amount, 0);
    const totalVatCollected = invoices.reduce((sum, inv) => sum + inv.vatAmount, 0);
    const totalPurchases = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const totalVatPaid = expenses.reduce((sum, exp) => sum + (exp.vatAmount || 0), 0);
    const vatOwed = totalVatCollected - totalVatPaid;

    // Create or update VAT return
    const existingReturn = await this.vatReturnRepo.findFirst({
      committeeId: committeeId,
      periodType: period.type,
      periodMonth: period.month,
      periodYear: period.year,
      periodQuarter: period.quarter
    });

    if (existingReturn) {
      existingReturn.totalSales = totalSales;
      existingReturn.totalVatCollected = totalVatCollected;
      existingReturn.totalPurchases = totalPurchases;
      existingReturn.totalVatPaid = totalVatPaid;
      existingReturn.vatOwed = vatOwed;
      return await this.vatReturnRepo.save(existingReturn);
    }

    return await this.vatReturnRepo.insert({
      committeeId: committeeId,
      periodType: period.type,
      periodMonth: period.month,
      periodYear: period.year,
      periodQuarter: period.quarter,
      startDate: startDate,
      endDate: endDate,
      totalSales: totalSales,
      totalVatCollected: totalVatCollected,
      totalPurchases: totalPurchases,
      totalVatPaid: totalVatPaid,
      vatOwed: vatOwed,
      status: VATReturnStatus.Draft
    });
  }

  private calculatePeriodDates(period: {
    type: 'monthly' | 'bi_monthly' | 'quarterly';
    month?: number;
    year: number;
    quarter?: number;
  }): { startDate: Date; endDate: Date } {
    let startDate: Date;
    let endDate: Date;

    if (period.type === 'monthly' && period.month) {
      startDate = new Date(period.year, period.month - 1, 1);
      endDate = new Date(period.year, period.month, 0);
    } else if (period.type === 'bi_monthly' && period.month) {
      const startMonth = period.month % 2 === 1 ? period.month : period.month - 1;
      startDate = new Date(period.year, startMonth - 1, 1);
      endDate = new Date(period.year, startMonth, 0);
    } else if (period.type === 'quarterly' && period.quarter) {
      const startMonth = (period.quarter - 1) * 3 + 1;
      startDate = new Date(period.year, startMonth - 1, 1);
      endDate = new Date(period.year, startMonth + 2, 0);
    } else {
      throw new Error('Invalid period configuration');
    }

    return { startDate, endDate };
  }
}

export const vatService = new VATService();




