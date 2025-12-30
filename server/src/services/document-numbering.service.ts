import { remult } from 'remult';
import { DocumentSeries, DocumentType } from '../entities/DocumentSeries';
import { pool } from '../remult.config';
import { Business, BusinessType } from '../entities/Business';

export class DocumentNumberingService {
  private seriesRepo = remult.repo(DocumentSeries);

  /**
   * Get or create default series for a document type
   */
  async getOrCreateDefaultSeries(
    businessId?: string,
    committeeId?: string,
    documentType: DocumentType = DocumentType.Receipt
  ): Promise<DocumentSeries> {
    if (!businessId && !committeeId) {
      throw new Error('Either businessId or committeeId must be provided');
    }

    // Check if default series exists
    const existing = await this.seriesRepo.findFirst({
      $or: [
        { businessId: businessId },
        { committeeId: committeeId }
      ],
      documentType: documentType,
      seriesName: 'default',
      isActive: true
    });

    if (existing) {
      return existing;
    }

    // Create default series
    let prefix = '';
    let business: Business | null = null;

    if (businessId) {
      business = await remult.repo(Business).findId(businessId);
    }

    switch (documentType) {
      case DocumentType.Receipt:
        prefix = 'REC';
        break;
      case DocumentType.Invoice:
        prefix = 'INV';
        break;
      case DocumentType.InvoiceReceipt:
        prefix = 'INV-REC';
        break;
      case DocumentType.CreditNote:
        prefix = 'CN';
        break;
      case DocumentType.BusinessDocument:
        prefix = 'DOC';
        break;
    }

    return await this.seriesRepo.insert({
      businessId: businessId,
      committeeId: committeeId,
      documentType: documentType,
      seriesName: 'default',
      prefix: prefix,
      currentNumber: 0,
      startNumber: 1,
      isActive: true
    });
  }

  /**
   * Get next number for a series (with transaction safety)
   */
  async getNextNumber(seriesId: string): Promise<number> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Lock the row for update
      const result = await client.query(
        `SELECT current_number, start_number 
         FROM document_series 
         WHERE id = $1 AND is_active = true 
         FOR UPDATE`,
        [seriesId]
      );

      if (result.rows.length === 0) {
        throw new Error('Document series not found or inactive');
      }

      const series = result.rows[0];
      const nextNumber = Math.max(
        series.current_number + 1,
        series.start_number
      );

      // Update current number
      await client.query(
        `UPDATE document_series 
         SET current_number = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [nextNumber, seriesId]
      );

      await client.query('COMMIT');
      return nextNumber;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Format document number with prefix
   */
  formatDocumentNumber(series: DocumentSeries, number: number): string {
    if (series.prefix) {
      return `${series.prefix}-${number.toString().padStart(6, '0')}`;
    }
    return number.toString();
  }

  /**
   * Verify sequential numbering for a series
   */
  async verifySeriesNumbering(
    businessId?: string,
    committeeId?: string,
    documentType: DocumentType = DocumentType.Receipt,
    seriesName?: string
  ): Promise<{ valid: boolean; issues: string[]; gaps: number[] }> {
    if (!businessId && !committeeId) {
      throw new Error('Either businessId or committeeId must be provided');
    }

    const issues: string[] = [];
    const gaps: number[] = [];

    const series = await this.seriesRepo.findFirst({
      $or: [
        { businessId: businessId },
        { committeeId: committeeId }
      ],
      documentType: documentType,
      seriesName: seriesName || 'default',
      isActive: true
    });

    if (!series) {
      return { valid: false, issues: ['Series not found'], gaps: [] };
    }

    // Get all documents of this type for this business/committee
    let documents: any[] = [];
    
    if (documentType === DocumentType.Receipt) {
      const receipts = await pool.query(
        `SELECT r.number, r.date 
         FROM receipts r 
         WHERE r.series_id = $1 
         ORDER BY r.number ASC`,
        [series.id]
      );
      documents = receipts.rows;
    } else if (documentType === DocumentType.Invoice || documentType === DocumentType.InvoiceReceipt) {
      const invoices = await pool.query(
        `SELECT i.number, i.date 
         FROM invoices i 
         WHERE i.series_id = $1 AND i.document_type = $2
         ORDER BY i.number ASC`,
        [series.id, documentType]
      );
      documents = invoices.rows;
    }

    if (documents.length === 0) {
      return { valid: true, issues: [], gaps: [] };
    }

    // Check for gaps and duplicates
    const numbers = documents.map(d => parseInt(d.number)).sort((a, b) => a - b);
    const duplicates = numbers.filter((n, i) => numbers.indexOf(n) !== i);
    
    if (duplicates.length > 0) {
      issues.push(`Duplicate numbers found: ${[...new Set(duplicates)].join(', ')}`);
    }

    // Check for gaps
    for (let i = 0; i < numbers.length - 1; i++) {
      const current = numbers[i];
      const next = numbers[i + 1];
      
      if (next !== current + 1) {
        const gapStart = current + 1;
        const gapEnd = next - 1;
        gaps.push(gapStart, gapEnd);
        issues.push(`Gap in numbering: ${current} -> ${next}`);
      }
    }

    // Check if current_number matches last document
    const lastNumber = numbers[numbers.length - 1];
    if (series.currentNumber < lastNumber) {
      issues.push(
        `Series current_number (${series.currentNumber}) is less than last document number (${lastNumber})`
      );
    }

    return {
      valid: issues.length === 0,
      issues,
      gaps
    };
  }

  /**
   * Get number range for a period
   */
  async getNumberRange(
    seriesId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{ firstNumber: number; lastNumber: number; count: number }> {
    // This would need to query the appropriate table based on document type
    // For now, return empty range
    return { firstNumber: 0, lastNumber: 0, count: 0 };
  }
}

export const documentNumberingService = new DocumentNumberingService();


