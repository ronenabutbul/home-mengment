import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { pool } from '../remult.config';
import { generateInviteCode } from '../utils/invite-code';
import { fileUploadService, OwnerData } from '../services/file-upload.service';
import { monthlyPaymentService } from '../services/monthly-payment.service';
import { receiptService } from '../services/receipt.service';
import { fileStorageService } from '../services/file-storage.service';
import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';

const router = Router();
const upload = multer({ dest: 'uploads/' });

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads', { recursive: true });
}

interface CommitteeSetupData {
  committee: {
    name: string;
    address?: string;
    contactName?: string;
    contactPhone?: string;
    contactEmail?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankBranch?: string;
    retroactiveMonths?: number;
  };
  buildings: Array<{
    name: string;
    address: string;
    floors?: number;
    apartmentsCount?: number;
  }>;
  apartments: Array<{
    buildingIndex: number;
    number: string;
    floor?: number;
    monthlyFee: number;
  }>;
  owners: Array<{
    name: string;
    email?: string;
    phone?: string;
    idNumber?: string;
    apartmentIndex?: number;
  }>;
}

/**
 * POST /api/committee/setup
 * Create a new committee with all initial data
 */
router.post('/setup', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const setupData: CommitteeSetupData = req.body;

    // Validate required fields
    if (!setupData.committee || !setupData.committee.name) {
      return res.status(400).json({ error: 'Committee name is required' });
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // First, verify the schema - check if invite_code column exists
      const schemaCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'committees' 
        AND column_name = 'invite_code'
      `);
      
      if (schemaCheck.rows.length === 0) {
        console.error('Schema check: invite_code column does not exist');
        // Try to add the column if it doesn't exist
        try {
          await client.query('ALTER TABLE committees ADD COLUMN IF NOT EXISTS invite_code VARCHAR(255) UNIQUE');
          await client.query('ALTER TABLE committees ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true');
          console.log('Added missing columns to committees table');
        } catch (alterError: any) {
          console.error('Failed to add columns:', alterError);
          throw new Error('Database schema error: invite_code column missing and could not be added');
        }
      }

      // Generate invite code
      let inviteCode = generateInviteCode();
      let codeExists = true;
      let attempts = 0;
      const maxAttempts = 10;
      
      while (codeExists && attempts < maxAttempts) {
        attempts++;
        try {
          const checkResult = await client.query(
            'SELECT id FROM committees WHERE invite_code = $1',
            [inviteCode]
          );
          if (checkResult.rows.length === 0) {
            codeExists = false;
          } else {
            inviteCode = generateInviteCode();
          }
        } catch (error: any) {
          console.error('Error checking invite code:', error);
          throw error;
        }
      }
      
      if (attempts >= maxAttempts) {
        throw new Error('Failed to generate unique invite code after multiple attempts');
      }

      // Create committee
      const committeeResult = await client.query(
        `INSERT INTO committees (admin_id, name, address, contact_name, contact_phone, contact_email, 
         bank_name, bank_account_number, bank_branch, invite_code, is_active, retroactive_months, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id`,
        [
          userId,
          setupData.committee.name,
          setupData.committee.address || null,
          setupData.committee.contactName || null,
          setupData.committee.contactPhone || null,
          setupData.committee.contactEmail || null,
          setupData.committee.bankName || null,
          setupData.committee.bankAccountNumber || null,
          setupData.committee.bankBranch || null,
          inviteCode,
          true,
          setupData.committee.retroactiveMonths || null,
        ]
      );

      const committeeId = committeeResult.rows[0].id;

      // Link user to committee in user_committees table (many-to-many) as Admin
      await client.query(
        `INSERT INTO user_committees (user_id, committee_id, role, is_active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, committee_id) DO UPDATE SET is_active = true, role = $3, updated_at = CURRENT_TIMESTAMP`,
        [userId, committeeId, 'Admin', true]
      );

      // Update current_committee_id in users table
      await client.query(
        'UPDATE users SET current_committee_id = $1 WHERE id = $2',
        [committeeId, userId]
      );

      // Create committee directories for file storage
      try {
        await fileStorageService.ensureCommitteeDirectories(committeeId);
        console.log(`Created directories for committee ${committeeId}`);
      } catch (dirError: any) {
        console.error('Error creating committee directories:', dirError);
        // Don't fail committee creation if directory creation fails
      }

      // Create buildings
      const buildingIds: string[] = [];
      for (const building of setupData.buildings || []) {
        const buildingResult = await client.query(
          `INSERT INTO buildings (committee_id, name, address, floors, apartments_count, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id`,
          [
            committeeId,
            building.name,
            building.address,
            building.floors || null,
            building.apartmentsCount || null,
          ]
        );
        buildingIds.push(buildingResult.rows[0].id);
      }

      // Create apartments
      const apartmentIds: string[] = [];
      for (let i = 0; i < (setupData.apartments || []).length; i++) {
        const apartment = setupData.apartments[i];
        const buildingId = buildingIds[apartment.buildingIndex];
        
        if (!buildingId) {
          throw new Error(`Invalid building index: ${apartment.buildingIndex}`);
        }

        const apartmentResult = await client.query(
          `INSERT INTO apartments (building_id, number, floor, monthly_fee, created_at, updated_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id`,
          [
            buildingId,
            apartment.number,
            apartment.floor || null,
            apartment.monthlyFee || 0,
          ]
        );
        apartmentIds.push(apartmentResult.rows[0].id);
      }

      // Create owners and link to apartments
      for (let i = 0; i < (setupData.owners || []).length; i++) {
        const owner = setupData.owners[i];
        
        const ownerResult = await client.query(
          `INSERT INTO owners (name, email, phone, id_number, preferred_language, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id`,
          [
            owner.name,
            owner.email || null,
            owner.phone || null,
            owner.idNumber || null,
            'he',
          ]
        );

        const ownerId = ownerResult.rows[0].id;

        // Link owner to apartment if specified
        if (owner.apartmentIndex !== undefined && owner.apartmentIndex !== null) {
          const apartmentId = apartmentIds[owner.apartmentIndex];
          if (apartmentId) {
            await client.query(
              'UPDATE apartments SET owner_id = $1 WHERE id = $2',
              [ownerId, apartmentId]
            );
          }
        }
      }

      await client.query('COMMIT');

      res.json({
        success: true,
        committeeId,
        inviteCode,
        message: 'Committee setup completed successfully',
      });
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('Committee setup error:', error);
      throw error;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Committee setup error:', error);
    res.status(500).json({
      error: error.message || 'Failed to setup committee',
    });
  }
});

/**
 * POST /api/committee/join
 * Join an existing committee using invite code
 */
router.post('/join', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { inviteCode, role } = req.body;

    if (!inviteCode) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    // Find committee by invite code
    const committeeResult = await pool.query(
      'SELECT id, name, is_active FROM committees WHERE invite_code = $1',
      [inviteCode]
    );

    if (committeeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid invite code' });
    }

    const committee = committeeResult.rows[0];

    if (!committee.is_active) {
      return res.status(400).json({ error: 'Committee is not active' });
    }

    // Link user to committee in user_committees table (many-to-many)
    await pool.query(
      `INSERT INTO user_committees (user_id, committee_id, role, is_active)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, committee_id) DO UPDATE SET is_active = true, updated_at = CURRENT_TIMESTAMP`,
      [userId, committee.id, role || 'CommitteeMember', true]
    );

    // Update committee_id in users table (for backward compatibility)
    await pool.query(
      'UPDATE users SET committee_id = $1 WHERE id = $2',
      [committee.id, userId]
    );

    // If role is Owner, create Owner record and link
    if (role === 'Owner') {
      // Get user email
      const userResult = await pool.query(
        'SELECT email FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length > 0) {
        const email = userResult.rows[0].email;
        
        // Check if owner already exists
        const ownerResult = await pool.query(
          'SELECT id FROM owners WHERE email = $1',
          [email]
        );

        let ownerId: string;
        if (ownerResult.rows.length > 0) {
          ownerId = ownerResult.rows[0].id;
        } else {
          // Create owner
          const newOwnerResult = await pool.query(
            `INSERT INTO owners (name, email, preferred_language, created_at, updated_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             RETURNING id`,
            [email.split('@')[0], email, 'he']
          );
          ownerId = newOwnerResult.rows[0].id;
        }

        // Link user to owner
        await pool.query(
          'UPDATE users SET owner_id = $1 WHERE id = $2',
          [ownerId, userId]
        );
      }
    }

    res.json({
      success: true,
      committeeId: committee.id,
      committeeName: committee.name,
      message: 'Successfully joined committee',
    });
  } catch (error: any) {
    console.error('Join committee error:', error);
    res.status(500).json({
      error: error.message || 'Failed to join committee',
    });
  }
});

/**
 * POST /api/committee/upload-owners
 * Upload file with owner data and return parsed data
 */
router.post('/upload-owners', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileExtension = path.extname(req.file.originalname).toLowerCase();

    let owners: OwnerData[];

    try {
      if (fileExtension === '.csv') {
        owners = await fileUploadService.parseCSVFile(filePath);
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        owners = await fileUploadService.parseExcelFile(filePath);
      } else {
        return res.status(400).json({ error: 'Unsupported file format. Please upload CSV or Excel file.' });
      }

      // Validate owners data
      const validation = fileUploadService.validateOwnersData(owners);
      
      // Clean up file
      await fileUploadService.deleteFile(filePath);

      if (!validation.valid) {
        return res.status(400).json({
          error: 'Validation failed',
          validationErrors: validation.errors,
        });
      }

      res.json({
        success: true,
        owners,
        count: owners.length,
      });
    } catch (error: any) {
      // Clean up file on error
      await fileUploadService.deleteFile(filePath);
      throw error;
    }
  } catch (error: any) {
    console.error('Upload owners error:', error);
    res.status(500).json({
      error: error.message || 'Failed to process file',
    });
  }
});

/**
 * GET /api/committee/invite-code/:code
 * Verify invite code and return committee info
 */
router.get('/invite-code/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const result = await pool.query(
      'SELECT id, name, is_active FROM committees WHERE invite_code = $1',
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid invite code' });
    }

    const committee = result.rows[0];

    res.json({
      valid: true,
      committee: {
        id: committee.id,
        name: committee.name,
        isActive: committee.is_active,
      },
    });
  } catch (error: any) {
    console.error('Verify invite code error:', error);
    res.status(500).json({
      error: error.message || 'Failed to verify invite code',
    });
  }
});

// Custom endpoint to get all buildings for user's committee
router.get('/buildings', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json([]);
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all buildings for this committee
    const buildingsResult = await pool.query(
      `SELECT b.*, 
              COUNT(a.id) as apartments_count
       FROM buildings b
       LEFT JOIN apartments a ON a.building_id = b.id
       WHERE b.committee_id = $1
       GROUP BY b.id
       ORDER BY b.name`,
      [committeeId]
    );
    
    const buildings = buildingsResult.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committee_id,
      name: row.name,
      address: row.address,
      floors: row.floors,
      apartmentsCount: parseInt(row.apartments_count) || 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    
    res.json(buildings);
  } catch (error: any) {
    console.error('Get buildings error:', error);
    res.status(500).json({ error: error.message || 'Failed to get buildings' });
  }
});

// Custom endpoint to get all apartments for user's committee (bypasses apiPrefilter limitation)
router.get('/apartments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json([]);
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all buildings for this committee
    const buildingsResult = await pool.query(
      'SELECT id FROM buildings WHERE committee_id = $1',
      [committeeId]
    );
    
    const buildingIds = buildingsResult.rows.map((row: any) => row.id);
    
    if (buildingIds.length === 0) {
      return res.json([]);
    }
    
    // Get all apartments for these buildings
    const apartmentsResult = await pool.query(
      `SELECT a.*, 
              json_build_object('id', b.id, 'name', b.name, 'address', b.address) as building,
              json_build_object('id', o.id, 'name', o.name, 'email', o.email) as owner
       FROM apartments a
       LEFT JOIN buildings b ON a.building_id = b.id
       LEFT JOIN owners o ON a.owner_id = o.id
       WHERE a.building_id = ANY($1::uuid[])
       ORDER BY a.number`,
      [buildingIds]
    );
    
    const apartments = apartmentsResult.rows.map((row: any) => ({
      id: row.id,
      buildingId: row.building_id,
      ownerId: row.owner_id,
      number: row.number,
      floor: row.floor,
      monthlyFee: parseFloat(row.monthly_fee),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      building: row.building,
      owner: row.owner
    }));
    
    res.json(apartments);
  } catch (error: any) {
    console.error('Get apartments error:', error);
    res.status(500).json({ error: error.message || 'Failed to get apartments' });
  }
});

// Custom endpoint to get all users for user's committee
router.get('/users', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json([]);
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all users in this committee (Owner, CommitteeMember, Treasurer)
    // Include name from owners table if available
    const usersResult = await pool.query(
      `SELECT u.id, u.email, u.role, u.owner_id, u.is_active, o.name
       FROM users u
       LEFT JOIN owners o ON u.owner_id = o.id
       WHERE u.committee_id = $1
       AND u.is_active = true
       AND u.role IN ('Owner', 'CommitteeMember', 'Treasurer')
       ORDER BY COALESCE(o.name, u.email)`,
      [committeeId]
    );
    
    const users = usersResult.rows.map((row: any) => ({
      id: row.id,
      email: row.email,
      role: row.role,
      ownerId: row.owner_id,
      isActive: row.is_active,
      name: row.name || null
    }));
    
    res.json(users);
  } catch (error: any) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message || 'Failed to get users' });
  }
});

// Custom endpoint to create owner with user account (can link to existing user or create new)
router.post('/owners', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    const { authService } = require('../services/auth.service');
    const { emailService } = require('../services/email.service');
    const { generateRandomPassword } = require('../utils/password');
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User not associated with a committee' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    const { name, email, phone, idNumber, apartmentId, password, sendCredentials, userId: existingUserId, propertyOwnerData } = req.body;
    
    let linkedUserId: string;
    
    // If existingUserId is provided, link to existing user
    if (existingUserId) {
      // Validate that the existing user belongs to the committee
      const existingUserResult = await pool.query(
        'SELECT id, email, owner_id, current_committee_id FROM users WHERE id = $1 AND current_committee_id = $2 AND is_active = true',
        [existingUserId, committeeId]
      );
      
      if (existingUserResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found in this committee' });
      }
      
      const existingUser = existingUserResult.rows[0];
      
      // Check if user is already linked to an owner
      if (existingUser.owner_id) {
        return res.status(409).json({ error: 'User is already linked to an owner' });
      }
      
      // Validate required fields
      if (!name) {
        return res.status(400).json({ error: 'Name is required' });
      }
      
      // Create owner and link to existing user
      const ownerResult = await pool.query(
        `INSERT INTO owners (name, email, phone, id_number, preferred_language, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id`,
        [name, existingUser.email, phone || null, idNumber || null, 'he']
      );
      
      const ownerId = ownerResult.rows[0].id;
      linkedUserId = existingUserId;
      
      // Link user to owner
      await pool.query(
        'UPDATE users SET owner_id = $1 WHERE id = $2',
        [ownerId, existingUserId]
      );
      
      // Handle property owner if provided (propertyOwnerData)
      let propertyOwnerId: string | null = null;
      if (propertyOwnerData && (propertyOwnerData.firstName || propertyOwnerData.lastName || propertyOwnerData.phone || propertyOwnerData.email)) {
        // Create property owner (without user account)
        const propertyOwnerName = [propertyOwnerData.firstName, propertyOwnerData.lastName].filter(Boolean).join(' ') || 'בעל נכס';
        const propertyOwnerResult = await pool.query(
          `INSERT INTO owners (name, email, phone, preferred_language, created_at, updated_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id`,
          [propertyOwnerName, propertyOwnerData.email || null, propertyOwnerData.phone || null, 'he']
        );
        propertyOwnerId = propertyOwnerResult.rows[0].id;
      }
      
      // Link apartment if provided
      if (apartmentId) {
        if (propertyOwnerId) {
          // Set property owner and tenant
          await pool.query(
            'UPDATE apartments SET owner_id = $1, tenant_id = $2 WHERE id = $3',
            [propertyOwnerId, ownerId, apartmentId]
          );
        } else {
          // Set tenant as owner (same person)
          await pool.query(
            'UPDATE apartments SET owner_id = $1, tenant_id = $1 WHERE id = $2',
            [ownerId, apartmentId]
          );
        }
      }
      
      // Get created owner
      const finalOwnerResult = await pool.query(
        'SELECT * FROM owners WHERE id = $1',
        [ownerId]
      );
      
      const owner = finalOwnerResult.rows[0];
      return res.json({
        id: owner.id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        idNumber: owner.id_number,
        userId: linkedUserId
      });
    }
    
    // Otherwise, create new user (existing behavior)
    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    
    // Check if email already exists
    const existingEmailResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (existingEmailResult.rows.length > 0) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }
    
    // Generate password if not provided
    const finalPassword = password || generateRandomPassword(12);
    
    // Create owner first
    const ownerResult = await pool.query(
      `INSERT INTO owners (name, email, phone, id_number, preferred_language, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id`,
      [name, email, phone || null, idNumber || null, 'he']
    );
    
    const ownerId = ownerResult.rows[0].id;
    
    // Create user account with role Owner
    try {
      const newUser = await authService.register(email, finalPassword, 'Owner');
      
      // Link user to owner and committee
      await pool.query(
        'UPDATE users SET owner_id = $1, committee_id = $2 WHERE id = $3',
        [ownerId, committeeId, newUser.id]
      );
      
      linkedUserId = newUser.id;
    } catch (error: any) {
      // If user creation fails, delete the owner
      await pool.query('DELETE FROM owners WHERE id = $1', [ownerId]);
      throw new Error(`Failed to create user account: ${error.message}`);
    }
    
    // Handle property owner if provided (propertyOwnerData)
    let propertyOwnerId: string | null = null;
    if (propertyOwnerData && (propertyOwnerData.firstName || propertyOwnerData.lastName || propertyOwnerData.phone || propertyOwnerData.email)) {
      // Create property owner (without user account)
      const propertyOwnerName = [propertyOwnerData.firstName, propertyOwnerData.lastName].filter(Boolean).join(' ') || 'בעל נכס';
      const propertyOwnerResult = await pool.query(
        `INSERT INTO owners (name, email, phone, preferred_language, created_at, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id`,
        [propertyOwnerName, propertyOwnerData.email || null, propertyOwnerData.phone || null, 'he']
      );
      propertyOwnerId = propertyOwnerResult.rows[0].id;
    }
    
    // Link apartment if provided
    if (apartmentId) {
      if (propertyOwnerId) {
        // Set property owner and tenant
        await pool.query(
          'UPDATE apartments SET owner_id = $1, tenant_id = $2 WHERE id = $3',
          [propertyOwnerId, ownerId, apartmentId]
        );
      } else {
        // Set tenant as owner (same person)
        await pool.query(
          'UPDATE apartments SET owner_id = $1, tenant_id = $1 WHERE id = $2',
          [ownerId, apartmentId]
        );
      }
    }
    
    // Send credentials email if requested
    if (sendCredentials !== false) {
      try {
        const resetToken = await authService.generateResetToken(email);
        await emailService.sendOwnerCredentials(email, name, finalPassword, resetToken);
      } catch (emailError: any) {
        console.error('Failed to send credentials email:', emailError);
        // Don't fail the request if email fails
      }
    }
    
    // Get created owner
    const finalOwnerResult = await pool.query(
      'SELECT * FROM owners WHERE id = $1',
      [ownerId]
    );
    
    const owner = finalOwnerResult.rows[0];
    res.json({
      id: owner.id,
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      idNumber: owner.id_number,
      userId: linkedUserId,
      password: sendCredentials === false ? finalPassword : undefined // Return password only if not sending email
    });
  } catch (error: any) {
    console.error('Create owner error:', error);
    res.status(500).json({ error: error.message || 'Failed to create owner' });
  }
});

// Custom endpoint to create property owner (without user account)
router.post('/create-property-owner', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User not associated with a committee' });
    }
    
    const { name, email, phone } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    // Create owner without user account
    const ownerResult = await pool.query(
      `INSERT INTO owners (name, email, phone, preferred_language, created_at, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, name, email, phone`,
      [name, email || null, phone || null, 'he']
    );
    
    const owner = ownerResult.rows[0];
    res.json({
      id: owner.id,
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
    });
  } catch (error: any) {
    console.error('Create property owner error:', error);
    res.status(500).json({ error: error.message || 'Failed to create property owner' });
  }
});

// Custom endpoint to get all owners for the user's committee
router.get('/owners', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json([]);
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all buildings for this committee
    const buildingResult = await pool.query(
      'SELECT id FROM buildings WHERE committee_id = $1',
      [committeeId]
    );
    const buildingIds = buildingResult.rows.map((row: any) => row.id);
    
    // Get all owners that:
    // 1. Have apartments in this committee's buildings, OR
    // 2. Have users with this committee_id (owners created through the system)
    let ownerResult;
    if (buildingIds.length === 0) {
      // No buildings, only get owners through users
      ownerResult = await pool.query(
        `SELECT o.*, 
                '[]'::json as apartments
         FROM owners o
         INNER JOIN users u ON o.id = u.owner_id 
         WHERE u.committee_id = $1
         ORDER BY o.name`,
        [committeeId]
      );
    } else {
      // Get owners with apartments or users
      // First, get owner IDs from apartments
      const apartmentOwnersResult = await pool.query(
        `SELECT DISTINCT owner_id 
         FROM apartments 
         WHERE building_id = ANY($1::uuid[]) 
           AND owner_id IS NOT NULL`,
        [buildingIds]
      );
      const apartmentOwnerIds = apartmentOwnersResult.rows.map((row: any) => row.owner_id);
      
      // Get owner IDs from users
      const userOwnersResult = await pool.query(
        `SELECT DISTINCT owner_id 
         FROM users 
         WHERE committee_id = $1 
           AND owner_id IS NOT NULL`,
        [committeeId]
      );
      const userOwnerIds = userOwnersResult.rows.map((row: any) => row.owner_id);
      
      // Combine and get unique owner IDs
      const allOwnerIds = [...new Set([...apartmentOwnerIds, ...userOwnerIds])];
      
      if (allOwnerIds.length === 0) {
        return res.json([]);
      }
      
      // Get owners with their apartments
      ownerResult = await pool.query(
        `SELECT o.id, o.name, o.email, o.phone, o.id_number, o.preferred_language, 
                o.created_at, o.updated_at,
                COALESCE(
                  (
                    SELECT json_agg(
                      json_build_object(
                        'id', a.id,
                        'number', a.number,
                        'floor', a.floor,
                        'buildingId', a.building_id
                      )
                    )
                    FROM apartments a
                    WHERE a.owner_id = o.id 
                      AND a.building_id = ANY($1::uuid[])
                  ),
                  '[]'::json
                ) as apartments
         FROM owners o
         WHERE o.id = ANY($2::uuid[])
         ORDER BY o.name`,
        [buildingIds, allOwnerIds]
      );
    }
    
    const owners = ownerResult.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      idNumber: row.id_number,
      preferredLanguage: row.preferred_language,
      apartments: Array.isArray(row.apartments) ? row.apartments : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    
    res.json(owners);
  } catch (error: any) {
    console.error('Get owners error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch owners' });
  }
});

// Custom endpoint to get current user's committee (bypasses apiPrefilter limitation)
router.get('/current', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // First, try to get current_committee_id from users table
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    let committeeId: string | null = null;
    
    if (userResult.rows.length > 0 && userResult.rows[0].current_committee_id) {
      committeeId = userResult.rows[0].current_committee_id;
    } else {
      // If no committee_id in users table, try to get from user_committees
      const userCommitteeResult = await pool.query(
        'SELECT committee_id FROM user_committees WHERE user_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 1',
        [userId]
      );
      
      if (userCommitteeResult.rows.length > 0) {
        committeeId = userCommitteeResult.rows[0].committee_id;
      } else {
        // Try to get from owner -> apartment -> building -> committee
        const ownerCommitteeResult = await pool.query(
          `SELECT DISTINCT c.id as committee_id
           FROM committees c
           INNER JOIN buildings b ON c.id = b.committee_id
           INNER JOIN apartments a ON b.id = a.building_id
           INNER JOIN owners o ON a.owner_id = o.id
           INNER JOIN users u ON o.id = u.owner_id
           WHERE u.id = $1
           LIMIT 1`,
          [userId]
        );
        
        if (ownerCommitteeResult.rows.length > 0) {
          committeeId = ownerCommitteeResult.rows[0].committee_id;
        }
      }
    }
    
    if (!committeeId) {
      return res.status(404).json({ error: 'No committee found for user' });
    }
    
    // Get committee details
    const committeeResult = await pool.query(
      'SELECT * FROM committees WHERE id = $1',
      [committeeId]
    );
    
    if (committeeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Committee not found' });
    }
    
    const committee = committeeResult.rows[0];
    res.json({
      id: committee.id,
      adminId: committee.admin_id,
      name: committee.name,
      address: committee.address,
      contactName: committee.contact_name,
      contactPhone: committee.contact_phone,
      contactEmail: committee.contact_email,
      bankName: committee.bank_name,
      bankAccountNumber: committee.bank_account_number,
      bankBranch: committee.bank_branch,
      inviteCode: committee.invite_code,
      taxId: committee.tax_id,
      retroactiveMonths: committee.retroactive_months,
      isActive: committee.is_active,
      createdAt: committee.created_at,
      updatedAt: committee.updated_at
    });
  } catch (error: any) {
    console.error('Get current committee error:', error);
    res.status(500).json({ error: error.message || 'Failed to get current committee' });
  }
});

// Update committee endpoint
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = req.params.id;
    
    // Ensure retroactive_months column exists (migration helper)
    try {
      await pool.query(`
        ALTER TABLE committees 
        ADD COLUMN IF NOT EXISTS retroactive_months INTEGER
      `);
    } catch (migrationError: any) {
      // Ignore if column already exists or other non-critical errors
      console.log('Migration check for retroactive_months:', migrationError.message);
    }
    
    // Get user's committeeId to verify access
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const userCommitteeId = userResult.rows[0].committee_id;
    
    // Verify user is updating their own committee
    if (userCommitteeId !== committeeId) {
      return res.status(403).json({ error: 'Access denied - can only update your own committee' });
    }
    
    // Get update data
    const {
      name,
      address,
      contactName,
      contactPhone,
      contactEmail,
      bankName,
      bankAccountNumber,
      bankBranch,
      taxId,
      retroactiveMonths
    } = req.body;
    
    // Build update query dynamically to handle null values correctly
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;
    
    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`);
      updateValues.push(name);
    }
    if (address !== undefined) {
      updateFields.push(`address = $${paramIndex++}`);
      updateValues.push(address);
    }
    if (contactName !== undefined) {
      updateFields.push(`contact_name = $${paramIndex++}`);
      updateValues.push(contactName);
    }
    if (contactPhone !== undefined) {
      updateFields.push(`contact_phone = $${paramIndex++}`);
      updateValues.push(contactPhone);
    }
    if (contactEmail !== undefined) {
      updateFields.push(`contact_email = $${paramIndex++}`);
      updateValues.push(contactEmail);
    }
    if (bankName !== undefined) {
      updateFields.push(`bank_name = $${paramIndex++}`);
      updateValues.push(bankName);
    }
    if (bankAccountNumber !== undefined) {
      updateFields.push(`bank_account_number = $${paramIndex++}`);
      updateValues.push(bankAccountNumber);
    }
    if (bankBranch !== undefined) {
      updateFields.push(`bank_branch = $${paramIndex++}`);
      updateValues.push(bankBranch);
    }
    if (taxId !== undefined) {
      updateFields.push(`tax_id = $${paramIndex++}`);
      updateValues.push(taxId);
    }
    if (retroactiveMonths !== undefined) {
      updateFields.push(`retroactive_months = $${paramIndex++}`);
      // Allow null values for retroactiveMonths (to clear the setting)
      updateValues.push(retroactiveMonths === null || retroactiveMonths === '' ? null : retroactiveMonths);
    }
    
    // Always update updated_at
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    if (updateFields.length === 1) {
      // Only updated_at, nothing to update
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    // Add committeeId as last parameter (paramIndex is already the next available index)
    updateValues.push(committeeId);
    const whereParamIndex = paramIndex; // paramIndex hasn't been incremented yet, so it's the correct index for committeeId
    
    const updateQuery = `UPDATE committees 
       SET ${updateFields.join(', ')}
       WHERE id = $${whereParamIndex}
       RETURNING *`;
    
    console.log('Update committee query:', updateQuery);
    console.log('Update committee values:', updateValues);
    console.log('Where param index:', whereParamIndex);
    
    const updateResult = await pool.query(updateQuery, updateValues);
    
    if (updateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Committee not found' });
    }
    
    const committee = updateResult.rows[0];
    res.json({
      id: committee.id,
      name: committee.name,
      address: committee.address,
      contactName: committee.contact_name,
      contactPhone: committee.contact_phone,
      contactEmail: committee.contact_email,
      bankName: committee.bank_name,
      bankAccountNumber: committee.bank_account_number,
      bankBranch: committee.bank_branch,
      inviteCode: committee.invite_code,
      taxId: committee.tax_id,
      retroactiveMonths: committee.retroactive_months,
      isActive: committee.is_active,
      createdAt: committee.created_at,
      updatedAt: committee.updated_at
    });
  } catch (error: any) {
    console.error('Update committee error:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    console.error('Committee ID:', req.params.id);
    res.status(500).json({ 
      error: error.message || 'Failed to update committee',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Custom endpoint to fetch all receipts for the user's committee
router.get('/receipts', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json([]);
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all buildings for this committee
    const buildingResult = await pool.query(
      'SELECT id FROM buildings WHERE committee_id = $1',
      [committeeId]
    );
    const buildingIds = buildingResult.rows.map((row: any) => row.id);
    
    if (buildingIds.length === 0) {
      return res.json([]);
    }
    
    // Get all apartments for these buildings
    const apartmentResult = await pool.query(
      'SELECT id FROM apartments WHERE building_id = ANY($1::uuid[])',
      [buildingIds]
    );
    const apartmentIds = apartmentResult.rows.map((row: any) => row.id);
    
    if (apartmentIds.length === 0) {
      return res.json([]);
    }
    
    // Get all receipts for these apartments with all relationships
    const receiptResult = await pool.query(
      `SELECT 
        r.*,
        a.id as apartment_id,
        a.number as apartment_number,
        a.floor as apartment_floor,
        a.building_id,
        b.name as building_name,
        b.address as building_address,
        o.id as owner_id,
        o.name as owner_name,
        o.email as owner_email,
        o.phone as owner_phone
      FROM receipts r
      INNER JOIN apartments a ON r.apartment_id = a.id
      INNER JOIN buildings b ON a.building_id = b.id
      LEFT JOIN owners o ON a.owner_id = o.id
      WHERE r.apartment_id = ANY($1::uuid[])
      ORDER BY r.date DESC, r.number DESC`,
      [apartmentIds]
    );
    
    // Load receipt items for each receipt
    const receiptIds = receiptResult.rows.map((row: any) => row.id);
    let itemsMap: { [key: string]: any[] } = {};
    if (receiptIds.length > 0) {
      const itemsResult = await pool.query(
        `SELECT * FROM receipt_items WHERE receipt_id = ANY($1::uuid[]) ORDER BY created_at`,
        [receiptIds]
      );
      itemsMap = itemsResult.rows.reduce((acc: any, row: any) => {
        if (!acc[row.receipt_id]) {
          acc[row.receipt_id] = [];
        }
        acc[row.receipt_id].push({
          id: row.id,
          receiptId: row.receipt_id,
          description: row.description,
          quantity: parseFloat(row.quantity),
          unitPrice: parseFloat(row.unit_price),
          totalAmount: parseFloat(row.total_amount),
          sku: row.sku || null,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        });
        return acc;
      }, {});
    }
    
    // Load payment months for each receipt (from apartment_monthly_payments)
    let paymentMonthsMap: { [key: string]: Array<{ month: number; year: number }> } = {};
    if (receiptIds.length > 0) {
      try {
        const paymentMonthsResult = await pool.query(
          `SELECT receipt_id, month, year 
           FROM apartment_monthly_payments 
           WHERE receipt_id = ANY($1::uuid[]) AND status = 'paid'
           ORDER BY year DESC, month DESC`,
          [receiptIds]
        );
        paymentMonthsMap = paymentMonthsResult.rows.reduce((acc: any, row: any) => {
          if (!acc[row.receipt_id]) {
            acc[row.receipt_id] = [];
          }
          acc[row.receipt_id].push({
            month: row.month,
            year: row.year
          });
          return acc;
        }, {});
      } catch (error: any) {
        // If table doesn't exist yet, just continue without payment months
        // This allows the endpoint to work before migration is run
        console.warn('Could not load payment months (table may not exist yet):', error.message);
        paymentMonthsMap = {};
      }
    }
    
    // Convert rows to receipt objects
    const receipts = receiptResult.rows.map((row: any) => ({
      id: row.id,
      number: row.number,
      apartmentId: row.apartment_id,
      amount: parseFloat(row.amount),
      date: row.date,
      description: row.description,
      periodMonth: row.period_month,
      periodYear: row.period_year,
      paymentPeriods: row.payment_periods ? (typeof row.payment_periods === 'string' ? JSON.parse(row.payment_periods) : row.payment_periods) : null,
      taxDetails: row.tax_details ? (typeof row.tax_details === 'string' ? JSON.parse(row.tax_details) : row.tax_details) : null,
      payerName: row.payer_name,
      payerIdNumber: row.payer_id_number,
      payerAddress: row.payer_address,
      payerPhone: row.payer_phone,
      payerEmail: row.payer_email,
      payerFromOwner: row.payer_from_owner,
      digitalSignature: row.digital_signature,
      signaturePublicKey: row.signature_public_key,
      signatureAlgorithm: row.signature_algorithm,
      signatureTimestamp: row.signature_timestamp,
      paymentMethod: row.payment_method,
      paymentDate: row.payment_date,
      paymentReference: row.payment_reference,
      pdfPath: row.pdf_path,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      items: itemsMap[row.id] || [],
      apartment: row.apartment_number ? {
        id: row.apartment_id,
        number: row.apartment_number,
        floor: row.apartment_floor,
        building: row.building_name ? {
          id: row.building_id,
          name: row.building_name,
          address: row.building_address
        } : null,
        owner: row.owner_name ? {
          id: row.owner_id,
          name: row.owner_name,
          email: row.owner_email,
          phone: row.owner_phone
        } : null
      } : null,
      paymentMonths: paymentMonthsMap[row.id] || []
    }));
    
    res.json(receipts);
  } catch (error: any) {
    console.error('Get receipts error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch receipts' });
  }
});

// Get last receipt date for the user's committee
router.get('/receipts/last-date', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json({ lastDate: null });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    const lastDate = await receiptService.getLastReceiptDate(committeeId);
    
    res.json({ lastDate: lastDate ? lastDate.toISOString().split('T')[0] : null });
  } catch (error: any) {
    console.error('Get last receipt date error:', error);
    res.status(500).json({ error: error.message || 'Failed to get last receipt date' });
  }
});

// Get unpaid months for an apartment
router.get('/apartments/:apartmentId/unpaid-months', authMiddleware, async (req, res) => {
  try {
    const { apartmentId } = req.params;
    const userId = req.user!.userId;
    
    // Verify user has access to this apartment
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Verify apartment belongs to user's committee
    const apartmentResult = await pool.query(
      `SELECT a.id, a.monthly_fee, a.created_at, b.committee_id 
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.id = $1 AND b.committee_id = $2`,
      [apartmentId, committeeId]
    );
    
    if (apartmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Apartment not found' });
    }
    
    const monthlyFeeRaw = apartmentResult.rows[0].monthly_fee;
    const monthlyFee = (monthlyFeeRaw !== null && monthlyFeeRaw !== undefined) 
      ? parseFloat(monthlyFeeRaw) 
      : 0;
    console.log('Unpaid months API - Apartment:', apartmentId, 'monthlyFeeRaw:', monthlyFeeRaw, 'monthlyFee:', monthlyFee);
    
    // Get all receipts for this apartment (both new format with payment_periods and old format with period_month/period_year)
    const receiptsResult = await pool.query(
      `SELECT payment_periods, period_month, period_year
       FROM receipts 
       WHERE apartment_id = $1`,
      [apartmentId]
    );
    
    // Collect all paid months (support both new and old format)
    const paidMonths = new Set<string>();
    receiptsResult.rows.forEach((row: any) => {
      // First, check payment_periods (new format - array of {month, year})
      if (row.payment_periods) {
        try {
          const periods = typeof row.payment_periods === 'string' 
            ? JSON.parse(row.payment_periods) 
            : row.payment_periods;
          if (Array.isArray(periods)) {
            periods.forEach((period: { month: number; year: number }) => {
              if (period && period.month && period.year) {
                paidMonths.add(`${period.year}-${period.month}`);
              }
            });
          }
        } catch (error) {
          console.error('Error parsing payment_periods:', error, row.payment_periods);
        }
      }
      // Also check old format (period_month, period_year) for backward compatibility
      if (row.period_month && row.period_year) {
        paidMonths.add(`${row.period_year}-${row.period_month}`);
      }
    });
    
    // Generate list of unpaid months (from apartment creation to current month, or last 24 months)
    const unpaidMonths: Array<{ month: number; year: number }> = [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    // Get apartment creation date or use last 24 months as default
    const apartmentCreated = apartmentResult.rows[0].created_at 
      ? new Date(apartmentResult.rows[0].created_at) 
      : new Date(now.getFullYear(), now.getMonth() - 24, 1);
    const startYear = apartmentCreated.getFullYear();
    const startMonth = apartmentCreated.getMonth() + 1;
    
    // Generate months from apartment creation to current month
    for (let year = startYear; year <= currentYear; year++) {
      const monthStart = year === startYear ? startMonth : 1;
      const monthEnd = year === currentYear ? currentMonth : 12;
      
      for (let month = monthStart; month <= monthEnd; month++) {
        const monthKey = `${year}-${month}`;
        if (!paidMonths.has(monthKey)) {
          unpaidMonths.push({ month, year });
        }
      }
    }
    
    // Sort by year and month (newest first)
    unpaidMonths.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return b.month - a.month;
    });
    
    console.log('Unpaid months API - Response:', {
      apartmentId,
      unpaidMonths: unpaidMonths.length,
      monthlyFee,
      monthlyFeeType: typeof monthlyFee,
      paidMonthsCount: paidMonths.size,
      paidMonths: Array.from(paidMonths)
    });
    
    // Ensure monthlyFee is a number, not null or undefined
    const responseMonthlyFee = (monthlyFee !== null && monthlyFee !== undefined && !isNaN(monthlyFee)) 
      ? monthlyFee 
      : 0;
    
    res.json({
      unpaidMonths,
      monthlyFee: responseMonthlyFee
    });
  } catch (error: any) {
    console.error('Get unpaid months error:', error);
    res.status(500).json({ error: error.message || 'Failed to get unpaid months' });
  }
});

// Get unpaid months for an apartment (new simplified endpoint using monthlyPaymentService)
router.get('/apartments/:apartmentId/monthly-payments/unpaid', authMiddleware, async (req, res) => {
  try {
    const { apartmentId } = req.params;
    const userId = req.user!.userId;
    
    // Verify user has access to this apartment
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Verify apartment belongs to user's committee
    const apartmentResult = await pool.query(
      `SELECT a.id, a.monthly_fee, a.created_at, b.committee_id 
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.id = $1 AND b.committee_id = $2`,
      [apartmentId, committeeId]
    );
    
    if (apartmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Apartment not found' });
    }
    
    const monthlyFeeRaw = apartmentResult.rows[0].monthly_fee;
    // Parse monthlyFee - handle both string and number types from DB
    let monthlyFee = 0;
    if (monthlyFeeRaw !== null && monthlyFeeRaw !== undefined) {
      if (typeof monthlyFeeRaw === 'string') {
        monthlyFee = parseFloat(monthlyFeeRaw) || 0;
      } else if (typeof monthlyFeeRaw === 'number') {
        monthlyFee = monthlyFeeRaw;
      } else {
        monthlyFee = parseFloat(String(monthlyFeeRaw)) || 0;
      }
    }
    
    console.log('Monthly payments unpaid API - Apartment:', apartmentId, 'monthlyFeeRaw:', monthlyFeeRaw, 'monthlyFeeRaw type:', typeof monthlyFeeRaw, 'monthlyFee:', monthlyFee);
    
    // Get unpaid months using the new service
    const unpaidMonths = await monthlyPaymentService.getUnpaidMonths(apartmentId);
    
    console.log('Monthly payments unpaid API - Response:', {
      apartmentId,
      unpaidMonths: unpaidMonths.length,
      monthlyFee,
      monthlyFeeType: typeof monthlyFee,
      firstFewMonths: unpaidMonths.slice(0, 5).map(m => `${m.month}/${m.year}`)
    });
    
    res.json({
      unpaidMonths,
      monthlyFee
    });
  } catch (error: any) {
    console.error('Get unpaid months error:', error);
    res.status(500).json({ error: error.message || 'Failed to get unpaid months' });
  }
});

// Get all monthly payments for an apartment
router.get('/apartments/:apartmentId/monthly-payments', authMiddleware, async (req, res) => {
  try {
    const { apartmentId } = req.params;
    const userId = req.user!.userId;
    
    // Verify user has access to this apartment
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Verify apartment belongs to user's committee
    const apartmentResult = await pool.query(
      `SELECT a.id, b.committee_id 
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.id = $1 AND b.committee_id = $2`,
      [apartmentId, committeeId]
    );
    
    if (apartmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Apartment not found' });
    }
    
    // Get all monthly payments
    const monthlyPayments = await monthlyPaymentService.getMonthlyPayments(apartmentId);
    
    res.json(monthlyPayments);
  } catch (error: any) {
    console.error('Get monthly payments error:', error);
    res.status(500).json({ error: error.message || 'Failed to get monthly payments' });
  }
});

// Initialize monthly payments for an apartment
router.post('/apartments/:apartmentId/monthly-payments/initialize', authMiddleware, async (req, res) => {
  try {
    const { apartmentId } = req.params;
    const userId = req.user!.userId;
    
    // Verify user has access to this apartment
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Verify apartment belongs to user's committee
    const apartmentResult = await pool.query(
      `SELECT a.id, b.committee_id 
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.id = $1 AND b.committee_id = $2`,
      [apartmentId, committeeId]
    );
    
    if (apartmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Apartment not found' });
    }
    
    // Initialize monthly payments
    const startDate = req.body.startDate ? new Date(req.body.startDate) : undefined;
    await monthlyPaymentService.initializeMonthlyPayments(apartmentId, startDate);
    
    res.json({ success: true, message: 'Monthly payments initialized' });
  } catch (error: any) {
    console.error('Initialize monthly payments error:', error);
    res.status(500).json({ error: error.message || 'Failed to initialize monthly payments' });
  }
});

// Get monthly payments for owner (all apartments)
router.get('/owner/monthly-payments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get committee retroactive_months setting
    const committeeResult = await pool.query(
      'SELECT retroactive_months, created_at FROM committees WHERE id = $1',
      [committeeId]
    );
    
    const retroactiveMonths = committeeResult.rows[0]?.retroactive_months || null;
    const committeeCreatedAt = committeeResult.rows[0]?.created_at || new Date();
    
    // Get all apartments for this owner
    const apartmentsResult = await pool.query(
      `SELECT a.id, a.monthly_fee, a.number, b.name as building_name
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.owner_id = $1 AND b.committee_id = $2`,
      [ownerId, committeeId]
    );
    
    if (apartmentsResult.rows.length === 0) {
      return res.json({
        monthlyPayments: [],
        totalPaid: 0,
        totalUnpaid: 0,
        unpaidCount: 0
      });
    }
    
    const apartmentIds = apartmentsResult.rows.map((row: any) => row.id);
    const monthlyPaymentsMap = new Map<string, any>();
    
    // Get all monthly payments for all apartments
    const paymentsResult = await pool.query(
      `SELECT amp.*, a.id as apartment_id, a.monthly_fee, a.number as apartment_number, b.name as building_name
       FROM apartment_monthly_payments amp
       JOIN apartments a ON amp.apartment_id = a.id
       JOIN buildings b ON a.building_id = b.id
       WHERE amp.apartment_id = ANY($1::uuid[])
       ORDER BY amp.year DESC, amp.month DESC`,
      [apartmentIds]
    );
    
    // Process existing payments
    paymentsResult.rows.forEach((row: any) => {
      const key = `${row.year}-${row.month}`;
      const monthlyFee = parseFloat(row.monthly_fee) || 0;
      const amount = parseFloat(row.amount) || monthlyFee;
      
      if (!monthlyPaymentsMap.has(key)) {
        monthlyPaymentsMap.set(key, {
          month: row.month,
          year: row.year,
          status: row.status,
          amount: amount,
          receiptId: row.receipt_id,
          paidAt: row.paid_at,
          apartments: []
        });
      }
      
      monthlyPaymentsMap.get(key)!.apartments.push({
        apartmentId: row.apartment_id,
        apartmentNumber: row.apartment_number,
        buildingName: row.building_name,
        amount: amount,
        status: row.status,
        receiptId: row.receipt_id
      });
    });
    
    // Generate all months that should exist (based on retroactive_months)
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    // Calculate start date
    let startDate: Date;
    if (retroactiveMonths !== null && retroactiveMonths > 0) {
      const monthsAgo = new Date(committeeCreatedAt);
      monthsAgo.setMonth(monthsAgo.getMonth() - retroactiveMonths);
      startDate = monthsAgo < new Date(committeeCreatedAt) ? monthsAgo : new Date(committeeCreatedAt);
    } else {
      startDate = new Date(committeeCreatedAt);
    }
    
    // Generate all months from start date to current month
    const allMonths: Array<{ month: number; year: number }> = [];
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth() + 1;
    
    for (let year = startYear; year <= currentYear; year++) {
      const monthStart = year === startYear ? startMonth : 1;
      const monthEnd = year === currentYear ? currentMonth : 12;
      
      for (let month = monthStart; month <= monthEnd; month++) {
        const key = `${year}-${month}`;
        if (!monthlyPaymentsMap.has(key)) {
          // Create unpaid month entry
          const defaultMonthlyFee = apartmentsResult.rows[0]?.monthly_fee || 0;
          monthlyPaymentsMap.set(key, {
            month: month,
            year: year,
            status: 'unpaid',
            amount: parseFloat(defaultMonthlyFee) || 0,
            receiptId: null,
            paidAt: null,
            apartments: apartmentsResult.rows.map((row: any) => ({
              apartmentId: row.id,
              apartmentNumber: row.number,
              buildingName: row.building_name,
              amount: parseFloat(row.monthly_fee) || 0,
              status: 'unpaid',
              receiptId: null
            }))
          });
        }
      }
    }
    
    // Convert map to array and sort
    const monthlyPayments = Array.from(monthlyPaymentsMap.values())
      .sort((a, b) => {
        if (a.year !== b.year) return b.year - a.year;
        return b.month - a.month;
      });
    
    // Calculate totals
    let totalPaid = 0;
    let totalUnpaid = 0;
    let unpaidCount = 0;
    
    monthlyPayments.forEach((payment) => {
      if (payment.status === 'paid') {
        totalPaid += payment.amount;
      } else if (payment.status === 'unpaid') {
        totalUnpaid += payment.amount;
        unpaidCount++;
      } else if (payment.status === 'partial') {
        // For partial, count only the unpaid portion
        const paidAmount = payment.apartments
          .filter((apt: any) => apt.status === 'paid')
          .reduce((sum: number, apt: any) => sum + apt.amount, 0);
        const unpaidAmount = payment.amount - paidAmount;
        totalPaid += paidAmount;
        totalUnpaid += unpaidAmount;
        if (unpaidAmount > 0) unpaidCount++;
      }
    });
    
    res.json({
      monthlyPayments,
      totalPaid,
      totalUnpaid,
      unpaidCount
    });
  } catch (error: any) {
    console.error('Get owner monthly payments error:', error);
    res.status(500).json({ error: error.message || 'Failed to get monthly payments' });
  }
});

// Get owner apartments with building info
router.get('/owner/apartments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get owner name
    const ownerResult = await pool.query(
      'SELECT name FROM owners WHERE id = $1',
      [ownerId]
    );
    
    if (ownerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Owner not found' });
    }
    
    const ownerName = ownerResult.rows[0].name;
    
    // Get all apartments for this owner with building info
    const apartmentsResult = await pool.query(
      `SELECT 
        a.id,
        a.number as apartment_number,
        b.id as building_id,
        b.name as building_name
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.owner_id = $1 AND b.committee_id = $2
       ORDER BY b.name, a.number`,
      [ownerId, committeeId]
    );
    
    // Get total number of buildings in committee
    const buildingsCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM buildings WHERE committee_id = $1',
      [committeeId]
    );
    
    const totalBuildings = parseInt(buildingsCountResult.rows[0].count) || 0;
    
    const apartments = apartmentsResult.rows.map((row: any) => ({
      id: row.id,
      apartmentNumber: row.apartment_number,
      buildingId: row.building_id,
      buildingName: row.building_name
    }));
    
    res.json({
      ownerName,
      apartments,
      totalBuildings
    });
  } catch (error: any) {
    console.error('Get owner apartments error:', error);
    res.status(500).json({ error: error.message || 'Failed to get owner apartments' });
  }
});

// Owner Inquiries Routes

// Get owner's inquiries (for owners)
router.get('/owner/inquiries', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    
    // Get all inquiries for this owner with related data
    const inquiriesResult = await pool.query(
      `SELECT 
        oi.id,
        oi.committee_id as "committeeId",
        oi.owner_id as "ownerId",
        oi.apartment_id as "apartmentId",
        oi.building_id as "buildingId",
        oi.subject,
        oi.custom_subject as "customSubject",
        oi.content,
        oi.status,
        oi.response,
        oi.created_at as "createdAt",
        oi.updated_at as "updatedAt",
        a.number as apartment_number,
        b.name as building_name,
        o.name as owner_name
       FROM owner_inquiries oi
       JOIN apartments a ON oi.apartment_id = a.id
       JOIN buildings b ON oi.building_id = b.id
       JOIN owners o ON oi.owner_id = o.id
       WHERE oi.owner_id = $1 
          OR (a.tenant_id = $1 AND oi.owner_id = a.tenant_id)
       ORDER BY oi.created_at DESC`,
      [ownerId]
    );
    
    const inquiries = inquiriesResult.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committeeId,
      ownerId: row.ownerId,
      apartmentId: row.apartmentId,
      buildingId: row.buildingId,
      subject: row.subject,
      customSubject: row.customSubject,
      content: row.content,
      status: row.status,
      response: row.response,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      apartment: {
        id: row.apartmentId,
        number: row.apartment_number
      },
      building: {
        id: row.buildingId,
        name: row.building_name
      },
      owner: {
        id: row.ownerId,
        name: row.owner_name
      }
    }));
    
    res.json(inquiries);
  } catch (error: any) {
    console.error('Get owner inquiries error:', error);
    res.status(500).json({ error: error.message || 'Failed to get owner inquiries' });
  }
});

// Create new inquiry (for owners)
router.post('/owner/inquiries', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { subject, customSubject, content } = req.body;
    
    // Validate required fields
    if (!subject || !content) {
      return res.status(400).json({ error: 'subject and content are required' });
    }
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    const committeeId = userResult.rows[0].current_committee_id;
    
    if (!committeeId) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }
    
    // Get first apartment for this tenant (user is the tenant/resident)
    const apartmentResult = await pool.query(
      `SELECT a.id, a.building_id, a.tenant_id, a.owner_id, b.committee_id
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.tenant_id = $1 AND b.committee_id = $2
       ORDER BY b.name, a.number
       LIMIT 1`,
      [ownerId, committeeId]
    );
    
    if (apartmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'No apartment found for this tenant' });
    }
    
    const apartment = apartmentResult.rows[0];
    const buildingId = apartment.building_id;
    
    // If subject is "other", customSubject is required
    if (subject === 'other' && !customSubject) {
      return res.status(400).json({ error: 'customSubject is required when subject is "other"' });
    }
    
    // Insert inquiry
    const insertResult = await pool.query(
      `INSERT INTO owner_inquiries 
       (committee_id, owner_id, apartment_id, building_id, subject, custom_subject, content, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
       RETURNING *`,
      [committeeId, ownerId, apartment.id, buildingId, subject, customSubject || null, content]
    );
    
    const inquiry = insertResult.rows[0];
    
    res.status(201).json({
      id: inquiry.id,
      committeeId: inquiry.committee_id,
      ownerId: inquiry.owner_id,
      apartmentId: inquiry.apartment_id,
      buildingId: inquiry.building_id,
      subject: inquiry.subject,
      customSubject: inquiry.custom_subject,
      content: inquiry.content,
      status: inquiry.status,
      response: inquiry.response,
      createdAt: inquiry.created_at,
      updatedAt: inquiry.updated_at
    });
  } catch (error: any) {
    console.error('Create owner inquiry error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint
    });
    res.status(500).json({ 
      error: error.message || 'Failed to create inquiry',
      details: process.env.NODE_ENV === 'development' ? {
        code: error.code,
        detail: error.detail,
        constraint: error.constraint
      } : undefined
    });
  }
});

// Get all owner inquiries (for committee)
router.get('/owner-inquiries', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get all inquiries for this committee with related data
    const inquiriesResult = await pool.query(
      `SELECT 
        oi.id,
        oi.committee_id as "committeeId",
        oi.owner_id as "ownerId",
        oi.apartment_id as "apartmentId",
        oi.building_id as "buildingId",
        oi.subject,
        oi.custom_subject as "customSubject",
        oi.content,
        oi.status,
        oi.response,
        oi.created_at as "createdAt",
        oi.updated_at as "updatedAt",
        a.number as apartment_number,
        b.name as building_name,
        o.name as owner_name
       FROM owner_inquiries oi
       JOIN apartments a ON oi.apartment_id = a.id
       JOIN buildings b ON oi.building_id = b.id
       JOIN owners o ON oi.owner_id = o.id
       WHERE oi.committee_id = $1
       ORDER BY oi.created_at DESC`,
      [committeeId]
    );
    
    const inquiries = inquiriesResult.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committeeId,
      ownerId: row.ownerId,
      apartmentId: row.apartmentId,
      buildingId: row.buildingId,
      subject: row.subject,
      customSubject: row.customSubject,
      content: row.content,
      status: row.status,
      response: row.response,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      apartment: {
        id: row.apartmentId,
        number: row.apartment_number
      },
      building: {
        id: row.buildingId,
        name: row.building_name
      },
      owner: {
        id: row.ownerId,
        name: row.owner_name
      }
    }));
    
    res.json(inquiries);
  } catch (error: any) {
    console.error('Get owner inquiries error:', error);
    res.status(500).json({ error: error.message || 'Failed to get owner inquiries' });
  }
});

// Get unread count for committee (MUST be before /owner-inquiries/:id route)
router.get('/owner-inquiries/unread-count', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized', count: 0 });
    }
    const userId = req.user.userId;
    
    // Check if pool is available
    if (!pool) {
      return res.json({ count: 0 });
    }
    
    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      return res.json({ count: 0 });
    }
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json({ count: 0 });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Check if inquiry_messages table exists
    let tableCheck;
    try {
      tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'inquiry_messages'
        )
      `);
    } catch (dbError: any) {
      return res.json({ count: 0 });
    }
    
    if (!tableCheck.rows[0].exists) {
      // Table doesn't exist yet, return 0
      return res.json({ count: 0 });
    }
    
    // Count unread messages from owners in committee's inquiries
    let countResult;
    try {
      countResult = await pool.query(
        `SELECT COUNT(*) as count
         FROM inquiry_messages im
         JOIN owner_inquiries oi ON im.inquiry_id = oi.id
         WHERE oi.committee_id = $1
           AND im.sender_type = 'owner'
           AND im.is_read = false
           AND im.sender_id != $2`,
        [committeeId, userId]
      );
    } catch (dbError: any) {
      return res.json({ count: 0 });
    }
    
    const count = parseInt(countResult.rows[0].count) || 0;
    
    res.json({ count });
  } catch (error: any) {
    // Return 0 instead of error to prevent UI issues
    if (!res.headersSent) {
      res.json({ count: 0 });
    } else {
      next(error);
    }
  }
});

// Get new inquiries count for committee (MUST be before /owner-inquiries/:id route)
router.get('/owner-inquiries/new-count', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized', count: 0 });
    }
    const userId = req.user.userId;
    
    // Check if pool is available
    if (!pool) {
      return res.json({ count: 0 });
    }
    
    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      return res.json({ count: 0 });
    }
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.json({ count: 0 });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Count new inquiries (open/in-progress) that committee hasn't viewed yet
    // Also count inquiries with new messages from owners
    // This ensures the notification disappears after viewing
    let countResult;
    try {
      countResult = await pool.query(
        `SELECT COUNT(DISTINCT oi.id) as count
         FROM owner_inquiries oi
         LEFT JOIN inquiry_messages im ON oi.id = im.inquiry_id AND im.sender_type = 'owner' AND im.is_read = false
         WHERE oi.committee_id = $1
           AND oi.status IN ('open', 'in_progress')
           AND (
             (oi.created_at > COALESCE(oi.last_viewed_by_committee, '1970-01-01'::timestamp) OR oi.last_viewed_by_committee IS NULL)
             OR im.id IS NOT NULL
           )`,
        [committeeId]
      );
    } catch (dbError: any) {
      console.error('[ERROR] GET /owner-inquiries/new-count - database error:', dbError);
      return res.json({ count: 0 });
    }
    
    const count = parseInt(countResult.rows[0].count) || 0;
    
    res.json({ count });
  } catch (error: any) {
    // Return 0 instead of error to prevent UI issues
    if (!res.headersSent) {
      res.json({ count: 0 });
    } else {
      next(error);
    }
  }
});

// Get single inquiry (for committee)
router.get('/owner-inquiries/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Get inquiry with related data
    const inquiryResult = await pool.query(
      `SELECT 
        oi.id,
        oi.committee_id as "committeeId",
        oi.owner_id as "ownerId",
        oi.apartment_id as "apartmentId",
        oi.building_id as "buildingId",
        oi.subject,
        oi.custom_subject as "customSubject",
        oi.content,
        oi.status,
        oi.response,
        oi.created_at as "createdAt",
        oi.updated_at as "updatedAt",
        a.number as apartment_number,
        b.name as building_name,
        o.name as owner_name,
        o.email as owner_email,
        o.phone as owner_phone
       FROM owner_inquiries oi
       JOIN apartments a ON oi.apartment_id = a.id
       JOIN buildings b ON oi.building_id = b.id
       JOIN owners o ON oi.owner_id = o.id
       WHERE oi.id = $1 AND oi.committee_id = $2`,
      [id, committeeId]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    const row = inquiryResult.rows[0];
    const inquiry = {
      id: row.id,
      committeeId: row.committeeId,
      ownerId: row.ownerId,
      apartmentId: row.apartmentId,
      buildingId: row.buildingId,
      subject: row.subject,
      customSubject: row.customSubject,
      content: row.content,
      status: row.status,
      response: row.response,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      apartment: {
        id: row.apartmentId,
        number: row.apartment_number
      },
      building: {
        id: row.buildingId,
        name: row.building_name
      },
      owner: {
        id: row.ownerId,
        name: row.owner_name,
        email: row.owner_email,
        phone: row.owner_phone
      }
    };
    
    // Update last_viewed_by_committee when committee views the inquiry
    await pool.query(
      'UPDATE owner_inquiries SET last_viewed_by_committee = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );
    
    res.json(inquiry);
  } catch (error: any) {
    console.error('Get inquiry error:', error);
    res.status(500).json({ error: error.message || 'Failed to get inquiry' });
  }
});

// Update inquiry (status and response) (for committee)
router.put('/owner-inquiries/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { status, response } = req.body;
    
    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }
    
    const committeeId = userResult.rows[0].current_committee_id;
    
    // Verify inquiry exists and belongs to committee
    const inquiryResult = await pool.query(
      'SELECT id FROM owner_inquiries WHERE id = $1 AND committee_id = $2',
      [id, committeeId]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    // Validate status if provided
    if (status && !['open', 'in_progress', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be: open, in_progress, or closed' });
    }
    
    // Build update query
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    
    if (status !== undefined) {
      updates.push(`status = $${paramIndex++}`);
      values.push(status);
    }
    
    if (response !== undefined) {
      updates.push(`response = $${paramIndex++}`);
      values.push(response);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    // Add updated_at
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    
    // Update last_viewed_by_committee when committee updates the inquiry
    updates.push(`last_viewed_by_committee = CURRENT_TIMESTAMP`);
    
    // Add id and committee_id to values
    values.push(id, committeeId);
    
    // Update inquiry
    const updateResult = await pool.query(
      `UPDATE owner_inquiries 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex} AND committee_id = $${paramIndex + 1}
       RETURNING *`,
      values
    );
    
    const inquiry = updateResult.rows[0];
    
    res.json({
      id: inquiry.id,
      committeeId: inquiry.committee_id,
      ownerId: inquiry.owner_id,
      apartmentId: inquiry.apartment_id,
      buildingId: inquiry.building_id,
      subject: inquiry.subject,
      customSubject: inquiry.custom_subject,
      content: inquiry.content,
      status: inquiry.status,
      response: inquiry.response,
      createdAt: inquiry.created_at,
      updatedAt: inquiry.updated_at
    });
  } catch (error: any) {
    console.error('Update inquiry error:', error);
    res.status(500).json({ error: error.message || 'Failed to update inquiry' });
  }
});

// Inquiry Messages Routes

// Get messages for an inquiry
router.get('/owner-inquiries/:id/messages', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(403).json({ error: 'User not found' });
    }
    
    const userOwnerId = userResult.rows[0].owner_id;
    const userCommitteeId = userResult.rows[0].committee_id;
    const isOwner = !!userOwnerId;
    const isCommitteeMember = !!userCommitteeId;
    
    // Get inquiry to verify access
    const inquiryResult = await pool.query(
      `SELECT oi.owner_id, oi.committee_id, oi.apartment_id, a.tenant_id
       FROM owner_inquiries oi
       LEFT JOIN apartments a ON oi.apartment_id = a.id
       WHERE oi.id = $1`,
      [id]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    const inquiry = inquiryResult.rows[0];
    
    // Verify access - check both owner_id (old inquiries) and tenant_id (new inquiries)
    if (isOwner && inquiry.owner_id !== userOwnerId && inquiry.tenant_id !== userOwnerId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (isCommitteeMember && inquiry.committee_id !== userCommitteeId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get messages
    const messagesResult = await pool.query(
      `SELECT 
        im.id,
        im.inquiry_id as "inquiryId",
        im.sender_id as "senderId",
        im.sender_type as "senderType",
        im.content,
        im.is_read as "isRead",
        im.created_at as "createdAt",
        im.updated_at as "updatedAt",
        u.email as sender_email
       FROM inquiry_messages im
       JOIN users u ON im.sender_id = u.id
       WHERE im.inquiry_id = $1
       ORDER BY im.created_at ASC`,
      [id]
    );
    
    const messages = messagesResult.rows.map((row: any) => ({
      id: row.id,
      inquiryId: row.inquiryId,
      senderId: row.senderId,
      senderType: row.senderType,
      content: row.content,
      isRead: row.isRead,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      sender: {
        id: row.senderId,
        email: row.sender_email
      }
    }));
    
    res.json(messages);
  } catch (error: any) {
    console.error('Get inquiry messages error:', error);
    res.status(500).json({ error: error.message || 'Failed to get messages' });
  }
});

// Send message to inquiry
router.post('/owner-inquiries/:id/messages', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Content is required' });
    }
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(403).json({ error: 'User not found' });
    }
    
    const userOwnerId = userResult.rows[0].owner_id;
    const userCommitteeId = userResult.rows[0].committee_id;
    const isOwner = !!userOwnerId;
    const isCommitteeMember = !!userCommitteeId;
    
    // Get inquiry to verify access
    const inquiryResult = await pool.query(
      'SELECT owner_id, committee_id FROM owner_inquiries WHERE id = $1',
      [id]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    const inquiry = inquiryResult.rows[0];
    
    // Determine sender type and verify access
    let senderType: string;
    if (isOwner && inquiry.owner_id === userOwnerId) {
      senderType = 'owner';
    } else if (isCommitteeMember && inquiry.committee_id === userCommitteeId) {
      senderType = 'committee';
    } else {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Insert message
    const insertResult = await pool.query(
      `INSERT INTO inquiry_messages 
       (inquiry_id, sender_id, sender_type, content, is_read)
       VALUES ($1, $2, $3, $4, false)
       RETURNING *`,
      [id, userId, senderType, content.trim()]
    );
    
    const message = insertResult.rows[0];
    
    res.status(201).json({
      id: message.id,
      inquiryId: message.inquiry_id,
      senderId: message.sender_id,
      senderType: message.sender_type,
      content: message.content,
      isRead: message.is_read,
      createdAt: message.created_at,
      updatedAt: message.updated_at
    });
  } catch (error: any) {
    console.error('Send inquiry message error:', error);
    res.status(500).json({ error: error.message || 'Failed to send message' });
  }
});

// Mark message as read
router.put('/owner-inquiries/:id/messages/:messageId/read', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id, messageId } = req.params;
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(403).json({ error: 'User not found' });
    }
    
    const userOwnerId = userResult.rows[0].owner_id;
    const userCommitteeId = userResult.rows[0].committee_id;
    const isOwner = !!userOwnerId;
    const isCommitteeMember = !!userCommitteeId;
    
    // Get inquiry to verify access
    const inquiryResult = await pool.query(
      'SELECT owner_id, committee_id FROM owner_inquiries WHERE id = $1',
      [id]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    const inquiry = inquiryResult.rows[0];
    
    // Verify access
    if (isOwner && inquiry.owner_id !== userOwnerId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (isCommitteeMember && inquiry.committee_id !== userCommitteeId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get message
    const messageResult = await pool.query(
      'SELECT sender_id, sender_type FROM inquiry_messages WHERE id = $1 AND inquiry_id = $2',
      [messageId, id]
    );
    
    if (messageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    const message = messageResult.rows[0];
    
    // Only mark as read if message is not from current user
    if (message.sender_id === userId) {
      return res.json({ success: true, message: 'Message is from current user' });
    }
    
    // Update message
    await pool.query(
      'UPDATE inquiry_messages SET is_read = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [messageId]
    );
    
    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark message as read error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark message as read' });
  }
});

// Get unread count for owner
router.get('/owner/inquiries/unread-count', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.json({ count: 0 });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    
    // Check if inquiry_messages table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'inquiry_messages'
      )
    `);
    
    if (!tableCheck.rows[0].exists) {
      // Table doesn't exist yet, return 0
      return res.json({ count: 0 });
    }
    
    // Count unread messages from committee in owner's inquiries
    const countResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM inquiry_messages im
       JOIN owner_inquiries oi ON im.inquiry_id = oi.id
       WHERE oi.owner_id = $1
         AND im.sender_type = 'committee'
         AND im.is_read = false
         AND im.sender_id != $2`,
      [ownerId, userId]
    );
    
    const count = parseInt(countResult.rows[0].count) || 0;
    
    res.json({ count });
  } catch (error: any) {
    console.error('Get unread count error:', error);
    // Return 0 instead of error to prevent UI issues
    res.json({ count: 0 });
  }
});


// Get status changes count for owner (inquiries with status changes)
router.get('/owner/inquiries/status-changes/unread-count', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.json({ count: 0 });
    }
    
    const ownerId = userResult.rows[0].owner_id;
    
    // Count inquiries where status was changed and owner hasn't viewed it yet
    // Status change is indicated by updated_at > created_at + 1 second
    // Owner hasn't viewed if updated_at > last_viewed_by_owner OR last_viewed_by_owner IS NULL
    // Include inquiries with status different from 'open' (in_progress or closed)
    const countResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM owner_inquiries oi
       JOIN apartments a ON oi.apartment_id = a.id
       WHERE (oi.owner_id = $1 OR a.tenant_id = $1)
         AND oi.updated_at > oi.created_at + INTERVAL '1 second'
         AND oi.status != 'open'
         AND (oi.updated_at > COALESCE(oi.last_viewed_by_owner, '1970-01-01'::timestamp) OR oi.last_viewed_by_owner IS NULL)`,
      [ownerId]
    );
    
    const count = parseInt(countResult.rows[0].count) || 0;
    
    res.json({ count });
  } catch (error: any) {
    console.error('Get status changes count error:', error);
    res.json({ count: 0 });
  }
});

// Mark inquiry as viewed (update last_viewed_by_owner or last_viewed_by_committee)
router.put('/owner-inquiries/:id/mark-viewed', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    
    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(403).json({ error: 'User not found' });
    }
    
    const userOwnerId = userResult.rows[0].owner_id;
    const userCommitteeId = userResult.rows[0].committee_id;
    const isOwner = !!userOwnerId;
    const isCommitteeMember = !!userCommitteeId;
    
    // Get inquiry to verify access
    const inquiryResult = await pool.query(
      `SELECT oi.owner_id, oi.committee_id, oi.apartment_id, a.tenant_id
       FROM owner_inquiries oi
       LEFT JOIN apartments a ON oi.apartment_id = a.id
       WHERE oi.id = $1`,
      [id]
    );
    
    if (inquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    const inquiry = inquiryResult.rows[0];
    
    // Verify access - check both owner_id (old inquiries) and tenant_id (new inquiries)
    if (isOwner && inquiry.owner_id !== userOwnerId && inquiry.tenant_id !== userOwnerId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (isCommitteeMember && inquiry.committee_id !== userCommitteeId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update last_viewed_by_owner or last_viewed_by_committee
    if (isOwner) {
      await pool.query(
        'UPDATE owner_inquiries SET last_viewed_by_owner = CURRENT_TIMESTAMP WHERE id = $1',
        [id]
      );
    } else if (isCommitteeMember) {
      await pool.query(
        'UPDATE owner_inquiries SET last_viewed_by_committee = CURRENT_TIMESTAMP WHERE id = $1',
        [id]
      );
    }
    
    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark inquiry as viewed error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark inquiry as viewed' });
  }
});

// Mark message as read
router.put('/messages/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const { pool } = require('../remult.config');
    
    // Get current message
    const messageResult = await pool.query(
      'SELECT read_by_users FROM messages WHERE id = $1',
      [id]
    );
    
    if (messageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    const readByUsers = messageResult.rows[0].read_by_users || [];
    
    // Add user to read list if not already there
    if (!readByUsers.includes(userId)) {
      readByUsers.push(userId);
      await pool.query(
        'UPDATE messages SET read_by_users = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [JSON.stringify(readByUsers), id]
      );
    }
    
    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark message as read error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark message as read' });
  }
});

// ========== Broadcast Messages Routes ==========

// Create broadcast message (committee only)
router.post('/broadcast-messages', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const userId = req.user.userId;
    const { title, content, isUrgent } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Create broadcast message - user query error:', dbError);
      return res.status(500).json({ error: 'Failed to get user information' });
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const committeeId = userResult.rows[0].current_committee_id;

    // Insert broadcast message
    let result;
    try {
      result = await pool.query(
        `INSERT INTO broadcast_messages (committee_id, title, content, is_urgent, read_by_owners)
         VALUES ($1, $2, $3, $4, '[]'::jsonb)
         RETURNING *`,
        [committeeId, title, content, isUrgent || false]
      );
    } catch (dbError: any) {
      console.error('Create broadcast message - insert error:', dbError);
      // Check if table doesn't exist
      if (dbError.message && dbError.message.includes('does not exist')) {
        return res.status(500).json({ error: 'Database table not found. Please run schema migration.' });
      }
      return res.status(500).json({ error: dbError.message || 'Failed to create broadcast message' });
    }

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Create broadcast message error:', error);
    res.status(500).json({ error: error.message || 'Failed to create broadcast message' });
  }
});

// Get all broadcast messages (committee)
router.get('/broadcast-messages', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!pool) {
      return res.json([]);
    }

    const userId = req.user.userId;

    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Get broadcast messages - user query error:', dbError);
      return res.json([]);
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const committeeId = userResult.rows[0].current_committee_id;

    // Check if broadcast_messages table exists
    let tableCheck;
    try {
      tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'broadcast_messages'
        )
      `);
    } catch (dbError: any) {
      console.error('Get broadcast messages - table check error:', dbError);
      return res.json([]);
    }

    if (!tableCheck.rows[0].exists) {
      // Table doesn't exist yet, return empty array
      return res.json([]);
    }

    // Get all broadcast messages for this committee
    let result;
    try {
      result = await pool.query(
        `SELECT 
          id,
          committee_id as "committeeId",
          title,
          content,
          is_urgent as "isUrgent",
          read_by_owners as "readByOwners",
          created_at as "createdAt",
          updated_at as "updatedAt",
          COALESCE(jsonb_array_length(COALESCE(read_by_owners, '[]'::jsonb)), 0) as "viewersCount"
         FROM broadcast_messages
         WHERE committee_id = $1
         ORDER BY created_at DESC`,
        [committeeId]
      );
    } catch (dbError: any) {
      console.error('Get broadcast messages - query error:', dbError);
      return res.json([]);
    }

    res.json(result.rows);
  } catch (error: any) {
    console.error('Get broadcast messages error:', error);
    res.json([]);
  }
});

// Get broadcast message viewers (committee only)
router.get('/broadcast-messages/:id/viewers', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    // Get user's committeeId
    const userResult = await pool.query(
      'SELECT current_committee_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const committeeId = userResult.rows[0].current_committee_id;

    // Get broadcast message
    const messageResult = await pool.query(
      'SELECT read_by_owners FROM broadcast_messages WHERE id = $1 AND committee_id = $2',
      [id, committeeId]
    );

    if (messageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Broadcast message not found' });
    }

    const readByOwners = messageResult.rows[0].read_by_owners || [];

    if (readByOwners.length === 0) {
      return res.json([]);
    }

    // Get owner details with their apartments
    const ownersResult = await pool.query(
      `SELECT DISTINCT ON (o.id)
        o.id,
        o.name,
        o.email,
        o.phone,
        a.number as apartment_number,
        b.name as building_name,
        b.address as building_address
       FROM owners o
       LEFT JOIN apartments a ON a.owner_id = o.id
       LEFT JOIN buildings b ON a.building_id = b.id
       WHERE o.id = ANY($1::uuid[])
       ORDER BY o.id, o.name`,
      [readByOwners]
    );

    res.json(ownersResult.rows);
  } catch (error: any) {
    console.error('Get broadcast message viewers error:', error);
    res.status(500).json({ error: error.message || 'Failed to get viewers' });
  }
});

// Get owner's broadcast messages
router.get('/owner/broadcast-messages', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;

    // Get user's ownerId and committeeId
    const userResult = await pool.query(
      'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const ownerId = userResult.rows[0].owner_id;
    const committeeId = userResult.rows[0].current_committee_id;

    if (!committeeId) {
      return res.json([]);
    }

    // Get all broadcast messages for this committee
    const result = await pool.query(
      `SELECT 
        id,
        committee_id as "committeeId",
        title,
        content,
        is_urgent as "isUrgent",
        read_by_owners as "readByOwners",
        created_at as "createdAt",
        updated_at as "updatedAt",
        CASE 
          WHEN read_by_owners @> $2::jsonb THEN true 
          ELSE false 
        END as "isRead"
       FROM broadcast_messages
       WHERE committee_id = $1
       ORDER BY created_at DESC`,
      [committeeId, JSON.stringify([ownerId])]
    );

    // Format response to camelCase
    const formattedRows = result.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committeeId,
      title: row.title,
      content: row.content,
      isUrgent: row.isUrgent,
      readByOwners: row.readByOwners,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      isRead: row.isRead || false
    }));

    res.json(formattedRows);
  } catch (error: any) {
    console.error('Get owner broadcast messages error:', error);
    res.status(500).json({ error: error.message || 'Failed to get broadcast messages' });
  }
});

// Mark broadcast message as read (owner)
router.put('/owner/broadcast-messages/:id/mark-read', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const ownerId = userResult.rows[0].owner_id;

    // Update read_by_owners array
    await pool.query(
      `UPDATE broadcast_messages
       SET read_by_owners = read_by_owners || $2::jsonb
       WHERE id = $1
         AND NOT (read_by_owners @> $2::jsonb)`,
      [id, JSON.stringify([ownerId])]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark broadcast message as read error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark as read' });
  }
});

// Get unread broadcast messages count (owner)
router.get('/owner/broadcast-messages/unread-count', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.json({ count: 0 });
    }

    if (!pool) {
      return res.json({ count: 0 });
    }

    const userId = req.user.userId;

    // Get user's ownerId and committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT owner_id, current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Get unread broadcast messages count - user query error:', dbError);
      return res.json({ count: 0 });
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.json({ count: 0 });
    }

    const ownerId = userResult.rows[0].owner_id;
    const committeeId = userResult.rows[0].current_committee_id;

    if (!committeeId) {
      return res.json({ count: 0 });
    }

    // Check if broadcast_messages table exists
    let tableCheck;
    try {
      tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'broadcast_messages'
        )
      `);
    } catch (dbError: any) {
      console.error('Get unread broadcast messages count - table check error:', dbError);
      return res.json({ count: 0 });
    }

    if (!tableCheck.rows[0].exists) {
      return res.json({ count: 0 });
    }

    // Count unread broadcast messages
    let countResult;
    try {
      countResult = await pool.query(
        `SELECT COUNT(*) as count
         FROM broadcast_messages
         WHERE committee_id = $1
           AND (read_by_owners IS NULL OR NOT (read_by_owners @> $2::jsonb))`,
        [committeeId, JSON.stringify([ownerId])]
      );
    } catch (dbError: any) {
      console.error('Get unread broadcast messages count - query error:', dbError);
      return res.json({ count: 0 });
    }

    const count = parseInt(countResult.rows[0].count) || 0;
    res.json({ count });
  } catch (error: any) {
    console.error('Get unread broadcast messages count error:', error);
    res.json({ count: 0 });
  }
});

// ========== Committee Inquiries Routes ==========

// Create committee inquiry (committee only)
router.post('/inquiries', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const userId = req.user.userId;
    const { ownerId, apartmentId, subject, content } = req.body;

    // Note: ownerId from frontend is actually tenantId (the resident)
    // We'll use it to find the tenant and get the property owner from the apartment
    if (!ownerId || !subject || !content) {
      return res.status(400).json({ error: 'Tenant ID, subject, and content are required' });
    }

    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Create committee inquiry - user query error:', dbError);
      return res.status(500).json({ error: 'Failed to get user information' });
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const committeeId = userResult.rows[0].current_committee_id;

    let finalApartmentId: string;
    let finalBuildingId: string;
    let finalTenantId: string; // The resident (who receives the inquiry)
    let finalOwnerId: string; // The property owner (for reference)

    // If apartmentId is provided, use it and get tenant_id and owner_id from it
    if (apartmentId) {
      let apartmentResult;
      try {
        apartmentResult = await pool.query(
          `SELECT 
            a.id as apartment_id,
            a.tenant_id,
            a.owner_id,
            b.id as building_id,
            b.committee_id
           FROM apartments a
           JOIN buildings b ON a.building_id = b.id
           WHERE a.id = $1 AND a.tenant_id = $2 AND b.committee_id = $3`,
          [apartmentId, ownerId, committeeId]
        );
      } catch (dbError: any) {
        console.error('Create committee inquiry - apartment query error:', dbError);
        return res.status(500).json({ error: 'Failed to get apartment information' });
      }

      if (apartmentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Apartment not found, does not belong to tenant, or not in this committee' });
      }

      finalApartmentId = apartmentResult.rows[0].apartment_id;
      finalBuildingId = apartmentResult.rows[0].building_id;
      finalTenantId = apartmentResult.rows[0].tenant_id;
      finalOwnerId = apartmentResult.rows[0].owner_id || apartmentResult.rows[0].tenant_id; // Fallback to tenant if no owner
    } else {
      // Get tenant's first apartment and building
      let tenantResult;
      try {
        tenantResult = await pool.query(
          `SELECT 
            a.id as apartment_id,
            a.tenant_id,
            a.owner_id,
            b.id as building_id
           FROM owners o
           JOIN apartments a ON a.tenant_id = o.id
           JOIN buildings b ON a.building_id = b.id
           WHERE o.id = $1 AND b.committee_id = $2
           LIMIT 1`,
          [ownerId, committeeId]
        );
      } catch (dbError: any) {
        console.error('Create committee inquiry - tenant query error:', dbError);
        return res.status(500).json({ error: 'Failed to get tenant information' });
      }

      if (tenantResult.rows.length === 0) {
        return res.status(404).json({ error: 'Tenant not found or not in this committee' });
      }

      finalApartmentId = tenantResult.rows[0].apartment_id;
      finalBuildingId = tenantResult.rows[0].building_id;
      finalTenantId = tenantResult.rows[0].tenant_id;
      finalOwnerId = tenantResult.rows[0].owner_id || tenantResult.rows[0].tenant_id; // Fallback to tenant if no owner
    }

    // Insert committee inquiry
    // Note: owner_id in committee_inquiries stores the tenant_id (who receives the inquiry)
    // The property owner (owner_id from apartment) is stored separately if needed
    let result;
    try {
      result = await pool.query(
        `INSERT INTO committee_inquiries (committee_id, owner_id, apartment_id, building_id, subject, content)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [committeeId, finalTenantId, finalApartmentId, finalBuildingId, subject, content]
      );
    } catch (dbError: any) {
      console.error('Create committee inquiry - insert error:', dbError);
      // Check if table doesn't exist
      if (dbError.message && dbError.message.includes('does not exist')) {
        return res.status(500).json({ error: 'Database table not found. Please run schema migration.' });
      }
      return res.status(500).json({ error: dbError.message || 'Failed to create committee inquiry' });
    }

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Create committee inquiry error:', error);
    res.status(500).json({ error: error.message || 'Failed to create committee inquiry' });
  }
});

// Get all committee inquiries (committee)
router.get('/inquiries', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!pool) {
      return res.json([]);
    }

    const userId = req.user.userId;

    // Get user's committeeId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT current_committee_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Get committee inquiries - user query error:', dbError);
      return res.json([]);
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const committeeId = userResult.rows[0].current_committee_id;

    // Check if committee_inquiries table exists
    let tableCheck;
    try {
      tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'committee_inquiries'
        )
      `);
    } catch (dbError: any) {
      console.error('Get committee inquiries - table check error:', dbError);
      return res.json([]);
    }

    if (!tableCheck.rows[0].exists) {
      return res.json([]);
    }

    // Get all committee inquiries
    let result;
    try {
      result = await pool.query(
        `SELECT 
          ci.id,
          ci.committee_id as "committeeId",
          ci.owner_id as "ownerId",
          ci.apartment_id as "apartmentId",
          ci.building_id as "buildingId",
          ci.subject,
          ci.content,
          ci.is_read as "isRead",
          ci.last_viewed_by_owner as "lastViewedByOwner",
          ci.created_at as "createdAt",
          ci.updated_at as "updatedAt",
          o.name as owner_name,
          o.email as owner_email,
          o.phone as owner_phone,
          a.number as apartment_number,
          b.name as building_name
         FROM committee_inquiries ci
         JOIN owners o ON ci.owner_id = o.id
         JOIN apartments a ON ci.apartment_id = a.id
         JOIN buildings b ON ci.building_id = b.id
         WHERE ci.committee_id = $1
         ORDER BY ci.created_at DESC`,
        [committeeId]
      );
    } catch (dbError: any) {
      console.error('Get committee inquiries - query error:', dbError);
      return res.json([]);
    }

    res.json(result.rows);
  } catch (error: any) {
    console.error('Get committee inquiries error:', error);
    res.json([]);
  }
});

// Get owner's committee inquiries
router.get('/owner/committee-inquiries', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!pool) {
      return res.json([]);
    }

    const userId = req.user.userId;

    // Get user's ownerId
    let userResult;
    try {
      userResult = await pool.query(
        'SELECT owner_id FROM users WHERE id = $1',
        [userId]
      );
    } catch (dbError: any) {
      console.error('Get owner committee inquiries - user query error:', dbError);
      return res.json([]);
    }

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const ownerId = userResult.rows[0].owner_id;

    // Check if committee_inquiries table exists
    let tableCheck;
    try {
      tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'committee_inquiries'
        )
      `);
    } catch (dbError: any) {
      console.error('Get owner committee inquiries - table check error:', dbError);
      return res.json([]);
    }

    if (!tableCheck.rows[0].exists) {
      return res.json([]);
    }

    // Get all committee inquiries for this owner
    let result;
    try {
      result = await pool.query(
        `SELECT 
          ci.id,
          ci.committee_id as "committeeId",
          ci.owner_id as "ownerId",
          ci.apartment_id as "apartmentId",
          ci.building_id as "buildingId",
          ci.subject,
          ci.content,
          ci.is_read as "isRead",
          ci.last_viewed_by_owner as "lastViewedByOwner",
          ci.created_at as "createdAt",
          ci.updated_at as "updatedAt",
          a.number as apartment_number,
          b.name as building_name
         FROM committee_inquiries ci
         JOIN apartments a ON ci.apartment_id = a.id
         JOIN buildings b ON ci.building_id = b.id
         WHERE ci.owner_id = $1 OR a.tenant_id = $1
         ORDER BY ci.created_at DESC`,
        [ownerId]
      );
    } catch (dbError: any) {
      console.error('Get owner committee inquiries - query error:', dbError);
      return res.json([]);
    }

    res.json(result.rows);
  } catch (error: any) {
    console.error('Get owner committee inquiries error:', error);
    res.json([]);
  }
});

// Mark committee inquiry as viewed (owner)
router.put('/owner/committee-inquiries/:id/mark-viewed', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const ownerId = userResult.rows[0].owner_id;

    // Update inquiry
    await pool.query(
      `UPDATE committee_inquiries
       SET is_read = true,
           last_viewed_by_owner = CURRENT_TIMESTAMP
       WHERE id = $1 AND owner_id = $2`,
      [id, ownerId]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark committee inquiry as viewed error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark as viewed' });
  }
});

// Get unread committee inquiries count (owner)
router.get('/owner/committee-inquiries/unread-count', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;

    // Get user's ownerId
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.json({ count: 0 });
    }

    const ownerId = userResult.rows[0].owner_id;

    // Count unread committee inquiries
    const countResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM committee_inquiries ci
       JOIN apartments a ON ci.apartment_id = a.id
       WHERE (ci.owner_id = $1 OR a.tenant_id = $1)
         AND (ci.is_read = false OR ci.last_viewed_by_owner IS NULL)`,
      [ownerId]
    );

    const count = parseInt(countResult.rows[0].count) || 0;
    res.json({ count });
  } catch (error: any) {
    console.error('Get unread committee inquiries count error:', error);
    res.json({ count: 0 });
  }
});

export default router;

