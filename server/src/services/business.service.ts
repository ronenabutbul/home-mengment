import { remult } from 'remult';
import { Business } from '../entities/Business';
import { pool } from '../remult.config';
import { BusinessRole } from '../entities/BusinessRole';
import { isBusinessOwner, isAdmin } from '../utils/authorization';
import { fileStorageService } from './file-storage.service';

export interface CreateBusinessData {
  type: string;
  name: string;
  taxId?: string;
  businessIdentifier?: string;
  businessAddress?: string;
  vatRate?: number;
  vatReportingPeriod?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
}

export interface UpdateBusinessData {
  name?: string;
  taxId?: string;
  businessIdentifier?: string;
  businessAddress?: string;
  vatRate?: number;
  vatReportingPeriod?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
  isActive?: boolean;
}

export class BusinessService {
  private businessRepo = remult.repo(Business);

  async createBusiness(userId: string, data: CreateBusinessData): Promise<Business> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Create business
      const businessResult = await client.query(
        `INSERT INTO businesses (
          admin_id, type, name, tax_id, business_identifier, business_address,
          vat_rate, vat_reporting_period, contact_name, contact_phone, contact_email,
          bank_name, bank_account_number, bank_branch, is_active, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id`,
        [
          userId,
          data.type,
          data.name,
          data.taxId || null,
          data.businessIdentifier || null,
          data.businessAddress || null,
          data.vatRate || 18.00,
          data.vatReportingPeriod || 'monthly',
          data.contactName || null,
          data.contactPhone || null,
          data.contactEmail || null,
          data.bankName || null,
          data.bankAccountNumber || null,
          data.bankBranch || null,
          true
        ]
      );

      const businessId = businessResult.rows[0].id;

      // Link user to business as Owner
      await client.query(
        `INSERT INTO user_businesses (user_id, business_id, role, is_active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, business_id) DO UPDATE SET is_active = true, role = $3, updated_at = CURRENT_TIMESTAMP`,
        [userId, businessId, BusinessRole.Owner, true]
      );

      // Set as current business
      await client.query(
        'UPDATE users SET current_business_id = $1 WHERE id = $2',
        [businessId, userId]
      );

      await client.query('COMMIT');

      // Ensure business directories exist
      await fileStorageService.ensureBusinessDirectories(businessId);

      // Return the created business - fetch directly from database to avoid Remult issues
      const businessData = await client.query(
        `SELECT * FROM businesses WHERE id = $1`,
        [businessId]
      );
      
      if (businessData.rows.length === 0) {
        throw new Error('Failed to retrieve created business');
      }

      // Create Business instance manually
      const business = new Business();
      const row = businessData.rows[0];
      business.id = row.id;
      business.adminId = row.admin_id;
      business.type = row.type as any;
      business.name = row.name;
      business.taxId = row.tax_id;
      business.businessIdentifier = row.business_identifier;
      business.businessAddress = row.business_address;
      business.vatRate = row.vat_rate;
      business.vatReportingPeriod = row.vat_reporting_period as any;
      business.contactName = row.contact_name;
      business.contactPhone = row.contact_phone;
      business.contactEmail = row.contact_email;
      business.bankName = row.bank_name;
      business.bankAccountNumber = row.bank_account_number;
      business.bankBranch = row.bank_branch;
      business.isActive = row.is_active;
      business.createdAt = new Date(row.created_at);
      business.updatedAt = new Date(row.updated_at);

      return business;
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('[BusinessService] Error creating business:', error);
      console.error('[BusinessService] Error stack:', error.stack);
      console.error('[BusinessService] Error details:', {
        message: error.message,
        code: error.code,
        detail: error.detail,
        constraint: error.constraint,
        table: error.table
      });
      throw error;
    } finally {
      client.release();
    }
  }

  async updateBusiness(businessId: string, userId: string, data: UpdateBusinessData): Promise<Business> {
    if (!isBusinessOwner(businessId) && !isAdmin()) {
      throw new Error('Unauthorized: Only business owner can update business');
    }

    const business = await this.businessRepo.findId(businessId);
    if (!business) {
      throw new Error('Business not found');
    }

    // Update fields
    if (data.name !== undefined) business.name = data.name;
    if (data.taxId !== undefined) business.taxId = data.taxId;
    if (data.businessIdentifier !== undefined) business.businessIdentifier = data.businessIdentifier;
    if (data.businessAddress !== undefined) business.businessAddress = data.businessAddress;
    if (data.vatRate !== undefined) business.vatRate = data.vatRate;
    if (data.vatReportingPeriod !== undefined) business.vatReportingPeriod = data.vatReportingPeriod as any;
    if (data.contactName !== undefined) business.contactName = data.contactName;
    if (data.contactPhone !== undefined) business.contactPhone = data.contactPhone;
    if (data.contactEmail !== undefined) business.contactEmail = data.contactEmail;
    if (data.bankName !== undefined) business.bankName = data.bankName;
    if (data.bankAccountNumber !== undefined) business.bankAccountNumber = data.bankAccountNumber;
    if (data.bankBranch !== undefined) business.bankBranch = data.bankBranch;
    if (data.isActive !== undefined) business.isActive = data.isActive;

    await business.save();
    return business;
  }

  async addUserToBusiness(businessId: string, adminUserId: string, targetUserId: string, role: BusinessRole): Promise<void> {
    if (!isBusinessOwner(businessId) && !isAdmin()) {
      throw new Error('Unauthorized: Only business owner can add users');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO user_businesses (user_id, business_id, role, is_active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, business_id) DO UPDATE SET role = $3, is_active = true, updated_at = CURRENT_TIMESTAMP`,
        [targetUserId, businessId, role, true]
      );

      await client.query('COMMIT');
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('[BusinessService] Error adding user to business:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async removeUserFromBusiness(businessId: string, adminUserId: string, targetUserId: string): Promise<void> {
    if (!isBusinessOwner(businessId) && !isAdmin()) {
      throw new Error('Unauthorized: Only business owner can remove users');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Deactivate instead of delete
      await client.query(
        'UPDATE user_businesses SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND business_id = $2',
        [targetUserId, businessId]
      );

      // If this was the current business, clear it
      const userResult = await client.query(
        'SELECT current_business_id FROM users WHERE id = $1',
        [targetUserId]
      );
      if (userResult.rows.length > 0 && userResult.rows[0].current_business_id === businessId) {
        await client.query(
          'UPDATE users SET current_business_id = NULL WHERE id = $1',
          [targetUserId]
        );
      }

      await client.query('COMMIT');
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('[BusinessService] Error removing user from business:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getUserBusinesses(userId: string): Promise<Business[]> {
    const result = await pool.query(
      `SELECT b.* FROM businesses b
       INNER JOIN user_businesses ub ON b.id = ub.business_id
       WHERE ub.user_id = $1 AND ub.is_active = true AND b.is_active = true
       ORDER BY b.created_at DESC`,
      [userId]
    );

    const businesses: Business[] = [];
    for (const row of result.rows) {
      // Create Business instance manually to avoid Remult authorization issues
      const business = new Business();
      business.id = row.id;
      business.adminId = row.admin_id;
      business.type = row.type as any;
      business.name = row.name;
      business.taxId = row.tax_id;
      business.businessIdentifier = row.business_identifier;
      business.businessAddress = row.business_address;
      business.vatRate = row.vat_rate;
      business.vatReportingPeriod = row.vat_reporting_period as any;
      business.contactName = row.contact_name;
      business.contactPhone = row.contact_phone;
      business.contactEmail = row.contact_email;
      business.bankName = row.bank_name;
      business.bankAccountNumber = row.bank_account_number;
      business.bankBranch = row.bank_branch;
      business.isActive = row.is_active;
      business.createdAt = new Date(row.created_at);
      business.updatedAt = new Date(row.updated_at);
      businesses.push(business);
    }

    return businesses;
  }

  async setCurrentBusiness(userId: string, businessId: string | null): Promise<void> {
    // Verify user has access to this business
    if (businessId) {
      const result = await pool.query(
        'SELECT id FROM user_businesses WHERE user_id = $1 AND business_id = $2 AND is_active = true',
        [userId, businessId]
      );
      if (result.rows.length === 0) {
        throw new Error('User does not have access to this business');
      }
    }

    await pool.query(
      'UPDATE users SET current_business_id = $1 WHERE id = $2',
      [businessId, userId]
    );
  }
}

export const businessService = new BusinessService();

