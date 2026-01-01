import { pool } from '../remult.config';
import { fileStorageService } from './file-storage.service';
import { CommitteeRole } from '../entities/CommitteeRole';
import { generateInviteCode } from '../utils/invite-code';

export interface CommitteeSetupData {
  name: string;
  address?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
  taxId?: string;
  retroactiveMonths?: number;
}

export class CommitteeSetupService {
  async setupCommittee(userId: string, data: CommitteeSetupData): Promise<string> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Validate required fields
      if (!data.name) {
        throw new Error('Committee name is required');
      }

      // Generate invite code
      let inviteCode = generateInviteCode();
      let codeExists = true;
      let attempts = 0;
      const maxAttempts = 10;
      
      while (codeExists && attempts < maxAttempts) {
        attempts++;
        const checkResult = await client.query(
          'SELECT id FROM committees WHERE invite_code = $1',
          [inviteCode]
        );
        if (checkResult.rows.length === 0) {
          codeExists = false;
        } else {
          inviteCode = generateInviteCode();
        }
      }

      if (attempts >= maxAttempts) {
        throw new Error('Failed to generate unique invite code');
      }

      // Create committee
      const committeeResult = await client.query(
        `INSERT INTO committees (
          admin_id, name, address, contact_name, contact_phone, contact_email,
          bank_name, bank_account_number, bank_branch, tax_id, invite_code,
          retroactive_months, is_active, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id`,
        [
          userId,
          data.name,
          data.address || null,
          data.contactName || null,
          data.contactPhone || null,
          data.contactEmail || null,
          data.bankName || null,
          data.bankAccountNumber || null,
          data.bankBranch || null,
          data.taxId || null,
          inviteCode,
          data.retroactiveMonths || null,
          true
        ]
      );

      const committeeId = committeeResult.rows[0].id;

      // Link user to committee as Admin
      await client.query(
        `INSERT INTO user_committees (user_id, committee_id, role, is_active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, committee_id) DO UPDATE SET is_active = true, role = $3, updated_at = CURRENT_TIMESTAMP`,
        [userId, committeeId, CommitteeRole.Admin, true]
      );

      // Set as current committee
      await client.query(
        'UPDATE users SET current_committee_id = $1 WHERE id = $2',
        [committeeId, userId]
      );

      // Ensure committee directories exist
      await fileStorageService.ensureCommitteeDirectories(committeeId);

      await client.query('COMMIT');
      return committeeId;
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('Error setting up committee:', error);
      throw error;
    } finally {
      client.release();
    }
  }
}

export const committeeSetupService = new CommitteeSetupService();



