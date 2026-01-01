import { remult } from 'remult';
import { Receipt } from '../entities/Receipt';
import { pool } from '../remult.config';

/**
 * Service to ensure compliance with Israeli Tax Authority requirements
 * Based on: https://www.gov.il/BlobFolder/service/registration-software-designed-managing-computerized-accounting-system/he/Service_Pages_Income_tax_horaot-131.pdf
 */
export class TaxComplianceService {
  private receiptRepo = remult.repo(Receipt);

  /**
   * Verify sequential numbering (required by tax authority)
   */
  async verifySequentialNumbering(): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = [];
    
    // Get all receipts ordered by number
    const receipts = await this.receiptRepo.find({
      orderBy: { number: 'asc' }
    });

    // Check for gaps in numbering
    for (let i = 0; i < receipts.length - 1; i++) {
      const current = receipts[i].number;
      const next = receipts[i + 1].number;
      
      if (next !== current + 1) {
        issues.push(`Gap in receipt numbering: ${current} -> ${next}`);
      }
    }

    // Check for duplicates
    const numbers = receipts.map(r => r.number);
    const duplicates = numbers.filter((n, i) => numbers.indexOf(n) !== i);
    if (duplicates.length > 0) {
      issues.push(`Duplicate receipt numbers: ${duplicates.join(', ')}`);
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  /**
   * Get receipt number range for a period (for reporting)
   */
  async getReceiptRange(startDate: Date, endDate: Date): Promise<{
    firstNumber: number;
    lastNumber: number;
    count: number;
  }> {
    const receipts = await this.receiptRepo.find({
      where: {
        date: { $gte: startDate, $lte: endDate }
      },
      orderBy: { number: 'asc' }
    });

    if (receipts.length === 0) {
      return { firstNumber: 0, lastNumber: 0, count: 0 };
    }

    return {
      firstNumber: receipts[0].number,
      lastNumber: receipts[receipts.length - 1].number,
      count: receipts.length
    };
  }

  /**
   * Generate tax report data (for submission to tax authority)
   */
  async generateTaxReport(startDate: Date, endDate: Date): Promise<{
    period: { start: Date; end: Date };
    receipts: Array<{
      number: number;
      date: Date;
      amount: number;
      vatAmount?: number;
      apartmentId: string;
    }>;
    summary: {
      totalAmount: number;
      totalVat: number;
      receiptCount: number;
    };
  }> {
    const receipts = await this.receiptRepo.find({
      where: {
        date: { $gte: startDate, $lte: endDate }
      },
      orderBy: { number: 'asc' }
    });

    const receiptData = receipts.map(r => ({
      number: r.number,
      date: r.date,
      amount: r.amount,
      vatAmount: r.taxDetails?.vatAmount,
      apartmentId: r.apartmentId
    }));

    const totalAmount = receipts.reduce((sum, r) => sum + r.amount, 0);
    const totalVat = receipts.reduce((sum, r) => sum + (r.taxDetails?.vatAmount || 0), 0);

    return {
      period: { start: startDate, end: endDate },
      receipts: receiptData,
      summary: {
        totalAmount,
        totalVat,
        receiptCount: receipts.length
      }
    };
  }

  /**
   * Ensure receipt format complies with tax authority requirements
   */
  validateReceiptFormat(receipt: Receipt): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields
    if (!receipt.number || receipt.number <= 0) {
      errors.push('Receipt number is required and must be positive');
    }

    if (!receipt.amount || receipt.amount <= 0) {
      errors.push('Receipt amount is required and must be positive');
    }

    if (!receipt.date) {
      errors.push('Receipt date is required');
    }

    if (!receipt.apartmentId) {
      errors.push('Apartment ID is required');
    }

    // Date validation
    if (receipt.date > new Date()) {
      errors.push('Receipt date cannot be in the future');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Archive receipts for long-term storage (7 years as required)
   */
  async archiveReceipts(beforeDate: Date): Promise<number> {
    // In a real implementation, this would move receipts to archive storage
    // For now, just return count
    const receipts = await this.receiptRepo.find({
      where: {
        date: { $lt: beforeDate }
      }
    });

    return receipts.length;
  }

  /**
   * Check if all receipts have PDFs (required for tax authority)
   */
  async checkReceiptPDFs(): Promise<{ allHavePDFs: boolean; missingCount: number; missingNumbers: number[] }> {
    const receipts = await this.receiptRepo.find();
    const missing = receipts.filter(r => !r.pdfPath);
    
    return {
      allHavePDFs: missing.length === 0,
      missingCount: missing.length,
      missingNumbers: missing.map(r => r.number)
    };
  }
}

export const taxComplianceService = new TaxComplianceService();











