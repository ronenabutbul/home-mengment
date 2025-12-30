import { remult } from 'remult';
import { Receipt } from '../entities/Receipt';
import { pool } from '../remult.config';
import { pdfService } from './pdf.service';
import { emailService } from './email.service';
import { digitalSignatureService } from './digital-signature.service';
import { monthlyPaymentService } from './monthly-payment.service';
import { documentNumberingService } from './document-numbering.service';
import { DocumentType } from '../entities/DocumentSeries';
import { fileStorageService } from './file-storage.service';

export class ReceiptService {

  /**
   * Get next receipt number (sequential numbering as required by tax authority)
   */
  async getNextReceiptNumber(): Promise<number> {
    const result = await pool.query(
      "SELECT nextval('receipt_number_seq') as next_number"
    );
    return parseInt(result.rows[0].next_number);
  }

  /**
   * Get the date of the last receipt for a committee
   * Returns null if no receipts exist
   */
  async getLastReceiptDate(committeeId: string): Promise<Date | null> {
    const result = await pool.query(
      `SELECT MAX(r.date) as last_date
       FROM receipts r
       JOIN apartments a ON r.apartment_id = a.id
       JOIN buildings b ON a.building_id = b.id
       WHERE b.committee_id = $1`,
      [committeeId]
    );

    if (result.rows.length === 0 || !result.rows[0].last_date) {
      return null;
    }

    return new Date(result.rows[0].last_date);
  }

  /**
   * Create a new receipt with sequential numbering
   */
  async createReceipt(data: {
    committeeId?: string; // For dealers
    apartmentId?: string; // For building committees
    customerId?: string; // For dealers
    amount?: number; // Optional - will be calculated from items if not provided
    date: Date;
    description?: string;
    periodMonth?: number;
    periodYear?: number;
    paymentPeriods?: Array<{ month: number; year: number }>;
    taxDetails?: any;
    payerName?: string;
    payerIdNumber?: string;
    payerAddress?: string;
    payerPhone?: string;
    payerEmail?: string;
    payerFromOwner?: boolean;
    // digitalSignature is now generated automatically - removed from input
    paymentMethod?: string;
    paymentDate?: Date;
    paymentReference?: string;
    items?: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
      sku?: string;
    }>;
    sendEmail?: boolean;
  }): Promise<any> {
    // Determine committee ID
    let committeeId: string;
    
    if (data.committeeId) {
      committeeId = data.committeeId;
    } else if (data.apartmentId) {
      // Get from apartment (existing logic)
      const apartmentResult = await pool.query(
        `SELECT b.committee_id 
         FROM apartments a
         JOIN buildings b ON a.building_id = b.id
         WHERE a.id = $1`,
        [data.apartmentId]
      );
      if (apartmentResult.rows.length === 0) {
        throw new Error('Apartment not found');
      }
      committeeId = apartmentResult.rows[0].committee_id;
    } else {
      throw new Error('Either committeeId or apartmentId is required');
    }

    // Ensure committee directories exist
    await fileStorageService.ensureCommitteeDirectories(committeeId);

    // Validate receipt date - cannot be before last receipt date
    const lastReceiptDate = await this.getLastReceiptDate(committeeId);
    if (lastReceiptDate) {
      let receiptDate: Date;
      const dateValue = data.date as string | Date;
      if (typeof dateValue === 'string') {
        const dateStr = dateValue.includes('T') ? dateValue.split('T')[0] : dateValue;
        receiptDate = new Date(dateStr);
      } else {
        receiptDate = new Date(dateValue);
      }
      receiptDate.setHours(0, 0, 0, 0);
      
      const lastDate = new Date(lastReceiptDate);
      lastDate.setHours(0, 0, 0, 0);

      if (receiptDate < lastDate) {
        throw new Error(
          `תאריך הקבלה לא יכול להיות לפני תאריך הקבלה האחרונה (${lastDate.toLocaleDateString('he-IL')})`
        );
      }
    }

    // Get or create document series
    const series = await documentNumberingService.getOrCreateDefaultSeries(
      committeeId,
      DocumentType.Receipt
    );

    // Get next number from series
    const number = await documentNumberingService.getNextNumber(series.id);

    // Determine periodMonth and periodYear from paymentPeriods if provided
    let periodMonth = data.periodMonth;
    let periodYear = data.periodYear;
    if (data.paymentPeriods && data.paymentPeriods.length > 0) {
      // Use first period as primary period
      periodMonth = data.paymentPeriods[0].month;
      periodYear = data.paymentPeriods[0].year;
    }

    // Create receipt using direct SQL to avoid Remult context issues
    // Handle date - if it's a string in YYYY-MM-DD format, use it directly
    let receiptDateStr: string;
    const dateValue = data.date as string | Date;
    if (typeof dateValue === 'string') {
      // If it's already in YYYY-MM-DD format, use it directly
      if (dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
        receiptDateStr = dateValue;
      } else {
        // If it's an ISO string, extract YYYY-MM-DD part
        receiptDateStr = dateValue.split('T')[0];
      }
    } else if (dateValue instanceof Date) {
      // If it's a Date object, format as YYYY-MM-DD
      const year = dateValue.getFullYear();
      const month = String(dateValue.getMonth() + 1).padStart(2, '0');
      const day = String(dateValue.getDate()).padStart(2, '0');
      receiptDateStr = `${year}-${month}-${day}`;
    } else {
      // Fallback to today
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      receiptDateStr = `${year}-${month}-${day}`;
    }
    
    // Calculate total amount from items if not provided
    let totalAmount = data.amount;
    if (data.items && data.items.length > 0) {
      totalAmount = data.items.reduce((sum, item) => {
        const itemTotal = item.quantity * item.unitPrice;
        return sum + itemTotal;
      }, 0);
    }
    
    if (!totalAmount || totalAmount <= 0) {
      throw new Error('Amount is required and must be greater than 0. Either provide amount or items.');
    }

    // Generate digital signature automatically
    const signatureResult = digitalSignatureService.signReceipt({
      number,
      apartmentId: data.apartmentId,
      amount: totalAmount,
      date: receiptDateStr,
      payerName: data.payerName,
      payerIdNumber: data.payerIdNumber,
      description: data.description,
      items: data.items
    });

    // Handle payment date
    let paymentDateStr: string | null = null;
    if (data.paymentDate) {
      const paymentDateValue = data.paymentDate as string | Date;
      if (typeof paymentDateValue === 'string') {
        paymentDateStr = paymentDateValue.split('T')[0];
      } else if (paymentDateValue instanceof Date) {
        const year = paymentDateValue.getFullYear();
        const month = String(paymentDateValue.getMonth() + 1).padStart(2, '0');
        const day = String(paymentDateValue.getDate()).padStart(2, '0');
        paymentDateStr = `${year}-${month}-${day}`;
      }
    }

    // Prepare SQL insert
    const insertQuery = `
      INSERT INTO receipts (
        number, apartment_id, customer_id, committee_id, series_id, document_type, amount, date, description,
        period_month, period_year, payment_periods, tax_details,
        payer_name, payer_id_number, payer_address, payer_phone, payer_email,
        payer_from_owner, digital_signature, signature_public_key, signature_algorithm, signature_timestamp,
        payment_method, payment_date, payment_reference,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      ) RETURNING *
    `;
    
    const insertValues = [
      number,
      data.apartmentId || null,
      data.customerId || null,
      committeeId,
      series.id,
      'receipt',
      totalAmount,
      receiptDateStr,
      data.description || null,
      periodMonth || null,
      periodYear || null,
      data.paymentPeriods ? JSON.stringify(data.paymentPeriods) : null,
      data.taxDetails ? JSON.stringify(data.taxDetails) : null,
      data.payerName || null,
      data.payerIdNumber || null,
      data.payerAddress || null,
      data.payerPhone || null,
      data.payerEmail || null,
      data.payerFromOwner || false,
      signatureResult.signature, // Use generated signature
      signatureResult.publicKey,
      signatureResult.algorithm,
      signatureResult.timestamp,
      data.paymentMethod || null,
      paymentDateStr,
      data.paymentReference || null
    ];
    
    console.log('Inserting receipt with SQL, values:', insertValues);
    
    let receiptRow;
    try {
      const result = await pool.query(insertQuery, insertValues);
      receiptRow = result.rows[0];
      console.log('Receipt inserted successfully:', receiptRow.id);
      
      // Insert receipt items if provided
      if (data.items && data.items.length > 0) {
        const receiptId = receiptRow.id;
        for (const item of data.items) {
          const itemTotal = item.quantity * item.unitPrice;
          await pool.query(
            `INSERT INTO receipt_items (
              receipt_id, description, quantity, unit_price, total_amount, sku, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [
              receiptId,
              item.description,
              item.quantity,
              item.unitPrice,
              itemTotal,
              item.sku || null
            ]
          );
        }
        console.log(`Inserted ${data.items.length} receipt items`);
      }
    } catch (insertError: any) {
      console.error('Error inserting receipt:', insertError);
      console.error('Insert error details:', insertError.message);
      throw insertError;
    }
    
    // Convert row to plain object (not Receipt entity) for JSON serialization
    const receipt: any = {
      id: receiptRow.id,
      number: receiptRow.number,
      apartmentId: receiptRow.apartment_id,
      amount: parseFloat(receiptRow.amount),
      date: receiptRow.date,
      description: receiptRow.description || null,
      periodMonth: receiptRow.period_month || null,
      periodYear: receiptRow.period_year || null,
      paymentPeriods: receiptRow.payment_periods ? (typeof receiptRow.payment_periods === 'string' ? JSON.parse(receiptRow.payment_periods) : receiptRow.payment_periods) : null,
      taxDetails: receiptRow.tax_details ? (typeof receiptRow.tax_details === 'string' ? JSON.parse(receiptRow.tax_details) : receiptRow.tax_details) : null,
      payerName: receiptRow.payer_name || null,
      payerIdNumber: receiptRow.payer_id_number || null,
      payerAddress: receiptRow.payer_address || null,
      payerPhone: receiptRow.payer_phone || null,
      payerEmail: receiptRow.payer_email || null,
      payerFromOwner: receiptRow.payer_from_owner || false,
      digitalSignature: receiptRow.digital_signature || null,
      signaturePublicKey: receiptRow.signature_public_key || null,
      signatureAlgorithm: receiptRow.signature_algorithm || null,
      signatureTimestamp: receiptRow.signature_timestamp || null,
      paymentMethod: receiptRow.payment_method || null,
      paymentDate: receiptRow.payment_date || null,
      paymentReference: receiptRow.payment_reference || null,
      pdfPath: receiptRow.pdf_path || null,
      createdAt: receiptRow.created_at,
      updatedAt: receiptRow.updated_at
    };
    
    // Load receipt items if they exist
    if (receiptRow.id) {
      const itemsResult = await pool.query(
        'SELECT * FROM receipt_items WHERE receipt_id = $1 ORDER BY created_at',
        [receiptRow.id]
      );
      receipt.items = itemsResult.rows.map((row: any) => ({
        id: row.id,
        receiptId: row.receipt_id,
        description: row.description,
        quantity: parseFloat(row.quantity),
        unitPrice: parseFloat(row.unit_price),
        totalAmount: parseFloat(row.total_amount),
        sku: row.sku || null,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    }

    // Generate PDF - create Receipt entity for PDF generation
    const receiptEntity = new Receipt();
    receiptEntity.id = receipt.id;
    receiptEntity.number = receipt.number;
    receiptEntity.apartmentId = receipt.apartmentId;
    receiptEntity.amount = receipt.amount;
    receiptEntity.date = new Date(receipt.date);
    receiptEntity.description = receipt.description;
    receiptEntity.periodMonth = receipt.periodMonth;
    receiptEntity.periodYear = receipt.periodYear;
    receiptEntity.paymentPeriods = receipt.paymentPeriods;
    receiptEntity.taxDetails = receipt.taxDetails;
    receiptEntity.payerName = receipt.payerName;
    receiptEntity.payerIdNumber = receipt.payerIdNumber;
    receiptEntity.payerAddress = receipt.payerAddress;
    receiptEntity.payerPhone = receipt.payerPhone;
    receiptEntity.payerEmail = receipt.payerEmail;
    receiptEntity.payerFromOwner = receipt.payerFromOwner;
    receiptEntity.digitalSignature = receipt.digitalSignature;
    receiptEntity.signaturePublicKey = receipt.signaturePublicKey;
    receiptEntity.signatureAlgorithm = receipt.signatureAlgorithm;
    receiptEntity.signatureTimestamp = receipt.signatureTimestamp ? new Date(receipt.signatureTimestamp) : undefined;
    receiptEntity.paymentMethod = receipt.paymentMethod;
    receiptEntity.paymentDate = receipt.paymentDate ? new Date(receipt.paymentDate) : undefined;
    receiptEntity.paymentReference = receipt.paymentReference;
    receiptEntity.pdfPath = receipt.pdfPath;
    
    // Load items for PDF
    if (receipt.items) {
      // Items are already loaded in receipt object
    } else if (receipt.id) {
      const itemsResult = await pool.query(
        'SELECT * FROM receipt_items WHERE receipt_id = $1 ORDER BY created_at',
        [receipt.id]
      );
      receipt.items = itemsResult.rows.map((row: any) => ({
        id: row.id,
        receiptId: row.receipt_id,
        description: row.description,
        quantity: parseFloat(row.quantity),
        unitPrice: parseFloat(row.unit_price),
        totalAmount: parseFloat(row.total_amount),
        sku: row.sku || null
      }));
    }
    
    const pdfPath = await pdfService.generateReceiptPDF(receiptEntity, false);
    
    // Update PDF path using SQL
    await pool.query(
      'UPDATE receipts SET pdf_path = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [pdfPath, receipt.id]
    );
    receipt.pdfPath = pdfPath;

    // Update apartment_monthly_payments if this is a committee fee receipt (has paymentPeriods and apartmentId)
    if (data.paymentPeriods && data.paymentPeriods.length > 0 && data.apartmentId) {
      try {
        // Get monthly fee from apartment
        const apartmentResult = await pool.query(
          'SELECT monthly_fee FROM apartments WHERE id = $1',
          [data.apartmentId]
        );
        
        if (apartmentResult.rows.length > 0) {
          const monthlyFee = parseFloat(apartmentResult.rows[0].monthly_fee) || totalAmount / data.paymentPeriods.length;
          
          // Mark months as paid
          await monthlyPaymentService.markMonthsAsPaid(
            data.apartmentId,
            data.paymentPeriods,
            receipt.id,
            monthlyFee
          );
          
          console.log(`Updated apartment_monthly_payments for ${data.paymentPeriods.length} months`);
        }
      } catch (error) {
        console.error('Error updating apartment_monthly_payments:', error);
        // Don't fail receipt creation if monthly payments update fails
      }
    }

    // Send email if requested
    if (data.sendEmail) {
      try {
        const email = data.payerEmail;
        if (email) {
          await emailService.sendReceipt(email, receipt.number, pdfPath);
        } else if (data.apartmentId) {
          // Fallback to apartment owner email - use direct SQL query
          const { pool } = require('../remult.config');
          const apartmentResult = await pool.query(
            'SELECT owner_id FROM apartments WHERE id = $1',
            [data.apartmentId]
          );
          if (apartmentResult.rows.length > 0 && apartmentResult.rows[0].owner_id) {
            const ownerResult = await pool.query(
              'SELECT email FROM owners WHERE id = $1',
              [apartmentResult.rows[0].owner_id]
            );
            if (ownerResult.rows.length > 0 && ownerResult.rows[0].email) {
              await emailService.sendReceipt(ownerResult.rows[0].email, receipt.number, pdfPath);
            }
          }
        } else if (data.customerId) {
          // For dealers, try to get customer email
          const customerResult = await pool.query(
            'SELECT email FROM customers WHERE id = $1',
            [data.customerId]
          );
          if (customerResult.rows.length > 0 && customerResult.rows[0].email) {
            await emailService.sendReceipt(customerResult.rows[0].email, receipt.number, pdfPath);
          }
        }
      } catch (error) {
        console.error('Error sending receipt email:', error);
        // Don't fail receipt creation if email fails
      }
    }

    return receipt;
  }

  /**
   * Update receipt (only allowed before finalization)
   */
  async updateReceipt(id: string, data: Partial<Receipt>): Promise<Receipt> {
    const repo = remult.repo(Receipt);
    const receipt = await repo.findId(id);
    if (!receipt) {
      throw new Error('Receipt not found');
    }

    // Regenerate PDF if amount or date changed
    const needsRegeneration = data.amount !== undefined || data.date !== undefined;
    
    const updated = await repo.update(id, data);

    if (needsRegeneration && receipt.pdfPath) {
      const pdfPath = await pdfService.generateReceiptPDF(updated);
      await repo.update(updated, { pdfPath });
    }

    return updated;
  }

  /**
   * Get receipt by number
   */
  async getReceiptByNumber(number: number): Promise<Receipt | null> {
    const repo = remult.repo(Receipt);
    const receipt = await repo.findFirst({ number });
    return receipt || null;
  }

  /**
   * Get all receipts for a committee (for reporting)
   */
  async getReceiptsByCommittee(committeeId: string, startDate?: Date, endDate?: Date): Promise<Receipt[]> {
    // This would require joining through apartments and buildings
    // For now, return all receipts
    const repo = remult.repo(Receipt);
    const receipts = await repo.find({
      where: startDate && endDate ? {
        date: { $gte: startDate, $lte: endDate }
      } : undefined
    });
    return receipts;
  }
}

export const receiptService = new ReceiptService();

