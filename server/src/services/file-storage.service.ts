import { join } from 'path';
import { mkdir, access, constants } from 'fs/promises';
import { existsSync } from 'fs';
import { pool } from '../remult.config';

const BASE_UPLOAD_DIR = process.env.UPLOAD_DIR || './server/uploads';
const COMMITTEES_DIR = 'committees';
const BUSINESSES_DIR = 'businesses';
const TEMP_DIR = 'temp';

export class FileStorageService {
  /**
   * Get base upload directory path
   */
  getBaseUploadPath(): string {
    return BASE_UPLOAD_DIR;
  }

  /**
   * Get committee upload directory path
   */
  getCommitteeUploadPath(committeeId: string): string {
    return join(BASE_UPLOAD_DIR, COMMITTEES_DIR, committeeId);
  }

  /**
   * Get receipts directory path for a committee
   */
  getReceiptsPath(committeeId: string): string {
    return join(this.getCommitteeUploadPath(committeeId), 'receipts');
  }

  /**
   * Get invoices directory path for a committee
   */
  getInvoicesPath(committeeId: string): string {
    return join(this.getCommitteeUploadPath(committeeId), 'invoices');
  }

  /**
   * Get documents directory path for a committee
   */
  getDocumentsPath(committeeId: string): string {
    return join(this.getCommitteeUploadPath(committeeId), 'documents');
  }

  /**
   * Get expenses directory path for a committee
   */
  getExpensesPath(committeeId: string): string {
    return join(this.getCommitteeUploadPath(committeeId), 'expenses');
  }

  /**
   * Get temp directory path
   */
  getTempPath(): string {
    return join(BASE_UPLOAD_DIR, TEMP_DIR);
  }

  /**
   * Get business upload directory path
   */
  getBusinessUploadPath(businessId: string): string {
    return join(BASE_UPLOAD_DIR, BUSINESSES_DIR, businessId);
  }

  /**
   * Get receipts directory path for a business
   */
  getBusinessReceiptsPath(businessId: string): string {
    return join(this.getBusinessUploadPath(businessId), 'receipts');
  }

  /**
   * Get invoices directory path for a business
   */
  getBusinessInvoicesPath(businessId: string): string {
    return join(this.getBusinessUploadPath(businessId), 'invoices');
  }

  /**
   * Get documents directory path for a business
   */
  getBusinessDocumentsPath(businessId: string): string {
    return join(this.getBusinessUploadPath(businessId), 'documents');
  }

  /**
   * Ensure all committee directories exist
   */
  async ensureCommitteeDirectories(committeeId: string): Promise<void> {
    const directories = [
      this.getCommitteeUploadPath(committeeId),
      this.getReceiptsPath(committeeId),
      this.getInvoicesPath(committeeId),
      this.getDocumentsPath(committeeId),
      this.getExpensesPath(committeeId)
    ];

    for (const dir of directories) {
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true });
      }
    }
  }

  /**
   * Ensure all business directories exist
   */
  async ensureBusinessDirectories(businessId: string): Promise<void> {
    const directories = [
      this.getBusinessUploadPath(businessId),
      this.getBusinessReceiptsPath(businessId),
      this.getBusinessInvoicesPath(businessId),
      this.getBusinessDocumentsPath(businessId)
    ];

    for (const dir of directories) {
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true });
      }
    }
  }

  /**
   * Get receipt file path
   */
  getReceiptPath(committeeId: string, filename: string): string {
    return join(this.getReceiptsPath(committeeId), filename);
  }

  /**
   * Get invoice file path
   */
  getInvoicePath(committeeId: string, filename: string): string {
    return join(this.getInvoicesPath(committeeId), filename);
  }

  /**
   * Get document file path
   */
  getDocumentPath(committeeId: string, filename: string): string {
    return join(this.getDocumentsPath(committeeId), filename);
  }

  /**
   * Get expense file path
   */
  getExpensePath(committeeId: string, filename: string): string {
    return join(this.getExpensesPath(committeeId), filename);
  }

  /**
   * Generate unique filename for receipt
   */
  generateReceiptFilename(receiptNumber: number, isCopy: boolean = false): string {
    const suffix = isCopy ? '_copy' : '_original';
    return `receipt_${receiptNumber}${suffix}.pdf`;
  }

  /**
   * Generate unique filename for invoice
   */
  generateInvoiceFilename(invoiceNumber: number, isCopy: boolean = false): string {
    const suffix = isCopy ? '_copy' : '_original';
    return `invoice_${invoiceNumber}${suffix}.pdf`;
  }

  /**
   * Check if file exists
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      await access(filePath, constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get committee ID from receipt (for migration purposes)
   */
  async getCommitteeIdFromReceipt(receiptId: string): Promise<string | null> {
    try {
      // First try to get from receipt directly
      const receiptResult = await pool.query(
        `SELECT committee_id, apartment_id 
         FROM receipts 
         WHERE id = $1`,
        [receiptId]
      );

      if (receiptResult.rows.length > 0) {
        const receipt = receiptResult.rows[0];
        
        // If committee_id exists, use it
        if (receipt.committee_id) {
          return receipt.committee_id;
        }

        // Otherwise, get from apartment -> building -> committee
        if (receipt.apartment_id) {
          const apartmentResult = await pool.query(
            `SELECT b.committee_id 
             FROM apartments a
             JOIN buildings b ON a.building_id = b.id
             WHERE a.id = $1`,
            [receipt.apartment_id]
          );

          if (apartmentResult.rows.length > 0) {
            return apartmentResult.rows[0].committee_id;
          }
        }
      }

      return null;
    } catch (error) {
      console.error('Error getting committee ID from receipt:', error);
      return null;
    }
  }

  /**
   * Migrate existing files to new structure
   * This will be called by a separate migration script
   */
  async migrateExistingFiles(): Promise<{ migrated: number; errors: number }> {
    let migrated = 0;
    let errors = 0;

    try {
      // Get all receipts
      const receiptsResult = await pool.query(
        `SELECT id, number, pdf_path, apartment_id, committee_id 
         FROM receipts 
         WHERE pdf_path IS NOT NULL`
      );

      for (const receipt of receiptsResult.rows) {
        try {
          let committeeId = receipt.committee_id;

          // If no committee_id, get from apartment
          if (!committeeId && receipt.apartment_id) {
            const apartmentResult = await pool.query(
              `SELECT b.committee_id 
               FROM apartments a
               JOIN buildings b ON a.building_id = b.id
               WHERE a.id = $1`,
              [receipt.apartment_id]
            );

            if (apartmentResult.rows.length > 0) {
              committeeId = apartmentResult.rows[0].committee_id;
            }
          }

          if (!committeeId) {
            console.warn(`No committee ID found for receipt ${receipt.id}, skipping...`);
            errors++;
            continue;
          }

          // Ensure directories exist
          await this.ensureCommitteeDirectories(committeeId);

          // Get old file path
          const oldPath = receipt.pdf_path;
          if (!oldPath || !existsSync(oldPath)) {
            console.warn(`File not found for receipt ${receipt.id}: ${oldPath}`);
            errors++;
            continue;
          }

          // Generate new filename and path
          const filename = this.generateReceiptFilename(receipt.number, false);
          const newPath = this.getReceiptPath(committeeId, filename);

          // Move file (using fs.rename)
          const { rename } = require('fs/promises');
          await rename(oldPath, newPath);

          // Update database
          await pool.query(
            `UPDATE receipts 
             SET pdf_path = $1, committee_id = $2 
             WHERE id = $3`,
            [newPath, committeeId, receipt.id]
          );

          migrated++;
        } catch (error: any) {
          console.error(`Error migrating receipt ${receipt.id}:`, error.message);
          errors++;
        }
      }

      return { migrated, errors };
    } catch (error) {
      console.error('Error in migrateExistingFiles:', error);
      throw error;
    }
  }
}

export const fileStorageService = new FileStorageService();


