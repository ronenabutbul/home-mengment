import { User } from '../entities/User';
import { hashPassword, comparePassword, generateRandomPassword } from '../utils/password';
import { generateToken, JWTPayload } from '../utils/jwt';
import { generateOTP, storeOTP, verifyOTP } from '../utils/otp';
import { emailService } from './email.service';
import { pool } from '../remult.config';
import crypto from 'crypto';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    language: string;
    currentBusinessId?: string;
    currentCommitteeId?: string;
  };
}

export interface OTPRequest {
  email: string;
}

export interface OTPVerification {
  email: string;
  code: string;
}

export class AuthService {
  async register(
    email: string, 
    password: string, 
    role?: string
  ): Promise<User> {
    try {
      // Check if user exists using SQL
      const existingResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );
      
      if (existingResult.rows.length > 0) {
        throw new Error('User already exists');
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Create user directly via SQL to bypass Remult authorization
        // No committee or business is created during registration - it will be created during setup
        const userResult = await client.query(
          `INSERT INTO users (email, password_hash, is_active, language, created_at, updated_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id, email, owner_id, current_business_id, current_committee_id, language, is_active, created_at, updated_at`,
          [email, passwordHash, true, 'he']
        );

        await client.query('COMMIT');

        const updatedRow = userResult.rows[0];
        
        // Create a User instance manually
        const user = new User();
        user.id = updatedRow.id;
        user.email = updatedRow.email;
        user.ownerId = updatedRow.owner_id || undefined;
        user.currentBusinessId = updatedRow.current_business_id || undefined;
        user.currentCommitteeId = updatedRow.current_committee_id || undefined;
        user.language = updatedRow.language;
        user.isActive = updatedRow.is_active;
        user.createdAt = new Date(updatedRow.created_at);
        user.updatedAt = new Date(updatedRow.updated_at);

        return user;
      } catch (error: any) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error: any) {
      console.error('AuthService.register error:', error);
      if (error.code === '23505') { // Unique violation
        throw new Error('User already exists');
      }
      throw error;
    }
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      console.log('[auth.service] Login attempt for email:', credentials.email);
      
      if (!credentials || !credentials.email || !credentials.password) {
        throw new Error('Email and password are required');
      }
      
      if (!pool) {
        console.error('[auth.service] Database pool is not available');
        throw new Error('Database connection error');
      }

      // Test database connection
      try {
        const testResult = await pool.query('SELECT 1 as test');
        console.log('[auth.service] Database connection test successful, result:', testResult.rows);
      } catch (dbTestError: any) {
        console.error('[auth.service] Database connection test failed:', dbTestError.message);
        console.error('[auth.service] Database connection test error stack:', dbTestError.stack);
        console.error('[auth.service] Database connection test error details:', {
          code: dbTestError.code,
          name: dbTestError.name,
          detail: dbTestError.detail,
          constraint: dbTestError.constraint,
          table: dbTestError.table
        });
        const dbError = new Error(`Database connection error: ${dbTestError.message}`);
        (dbError as any).code = dbTestError.code;
        throw dbError;
      }

      // Find user using SQL
      let result;
      try {
        result = await pool.query(
          'SELECT id, email, password_hash, current_business_id, current_committee_id, language, is_active FROM users WHERE email = $1',
          [credentials.email]
        );
        console.log('[auth.service] Query result:', result.rows.length, 'rows');
      } catch (queryError: any) {
        console.error('[auth.service] Query error:', queryError.message);
        console.error('[auth.service] Query error stack:', queryError.stack);
        console.error('[auth.service] Query error details:', {
          code: queryError.code,
          name: queryError.name,
          detail: queryError.detail,
          constraint: queryError.constraint,
          table: queryError.table
        });
        // Re-throw the original error with more details
        const dbError = new Error(`Database query error: ${queryError.message}`);
        (dbError as any).originalError = queryError;
        (dbError as any).code = queryError.code;
        throw dbError;
      }

      if (result.rows.length === 0) {
        console.log('[auth.service] User not found');
        // Return 401 for user not found (authentication error, not server error)
        const notFoundError = new Error('Invalid credentials');
        (notFoundError as any).statusCode = 401;
        throw notFoundError;
      }

      const row = result.rows[0];
      console.log('[auth.service] User found:', { id: row.id, is_active: row.is_active });
      
      if (!row.is_active) {
        console.log('[auth.service] User is inactive');
        throw new Error('Invalid credentials');
      }

      if (!row.password_hash) {
        console.log('[auth.service] User has no password hash');
        throw new Error('Invalid credentials');
      }

      console.log('[auth.service] Comparing password');
      let isValid: boolean;
      try {
        isValid = await comparePassword(credentials.password, row.password_hash);
      } catch (compareError: any) {
        console.error('[auth.service] Password comparison error:', compareError.message);
        console.error('[auth.service] Password comparison error stack:', compareError.stack);
        throw new Error('Password verification failed');
      }
      
      if (!isValid) {
        console.log('[auth.service] Invalid password');
        throw new Error('Invalid credentials');
      }

      console.log('[auth.service] Password valid, generating token');
      let token: string;
      try {
        token = generateToken({
          userId: row.id,
          email: row.email,
          role: 'User' // Default role for backward compatibility
        });
      } catch (tokenError: any) {
        console.error('[auth.service] Token generation error:', tokenError.message);
        console.error('[auth.service] Token generation error stack:', tokenError.stack);
        throw new Error('Token generation failed');
      }

      console.log('[auth.service] Login successful');
      return {
        token,
        user: {
          id: row.id,
          email: row.email,
          language: row.language || 'he',
          currentBusinessId: row.current_business_id,
          currentCommitteeId: row.current_committee_id
        }
      };
    } catch (error: any) {
      console.error('[auth.service] Login error:', error);
      console.error('[auth.service] Login error stack:', error.stack);
      console.error('[auth.service] Login error details:', {
        message: error.message,
        code: error.code,
        name: error.name,
        detail: error.detail
      });
      
      // Re-throw with a more user-friendly message for database errors
      if (error.code && error.code.startsWith('2')) {
        throw new Error('Database connection error. Please try again later.');
      }
      
      // If it's already a user-friendly error, re-throw it
      if (error.message && (
        error.message.includes('Invalid credentials') ||
        error.message.includes('required') ||
        error.message.includes('Database connection error') ||
        error.message.includes('Password verification failed') ||
        error.message.includes('Token generation failed') ||
        error.message.includes('Database query error')
      )) {
        throw error;
      }
      
      // For unexpected errors, wrap them
      throw new Error(error.message || 'Login failed');
    }
  }

  async requestOTP(email: string): Promise<void> {
    // Find user using SQL
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const code = generateOTP();
    storeOTP(email, code);

    // Send OTP via email
    await emailService.sendOTP(email, code);
  }

  async verifyOTP(verification: OTPVerification): Promise<LoginResponse> {
    const isValid = verifyOTP(verification.email, verification.code);
    if (!isValid) {
      throw new Error('Invalid OTP');
    }

    // Find user using SQL
    const result = await pool.query(
      'SELECT id, email, current_business_id, current_committee_id, language, is_active FROM users WHERE email = $1',
      [verification.email]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      throw new Error('User not found or inactive');
    }

    const row = result.rows[0];

    const token = generateToken({
      userId: row.id,
      email: row.email,
      role: 'User' // Default role for backward compatibility
    });

    return {
      token,
      user: {
        id: row.id,
        email: row.email,
        language: row.language,
        currentBusinessId: row.current_business_id,
        currentCommitteeId: row.current_committee_id
      }
    };
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    // Find user using SQL
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const row = result.rows[0];
    const isValid = await comparePassword(oldPassword, row.password_hash);
    if (!isValid) {
      throw new Error('Invalid password');
    }

    const newPasswordHash = await hashPassword(newPassword);
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, userId]
    );
  }

  async resetPassword(email: string, newPassword: string): Promise<void> {
    // Find user using SQL
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const newPasswordHash = await hashPassword(newPassword);
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP, reset_token = NULL, reset_token_expires = NULL WHERE email = $2',
      [newPasswordHash, email]
    );
  }

  /**
   * Generate a password reset token for a user
   */
  async generateResetToken(email: string): Promise<string> {
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    // Generate a secure random token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // Token valid for 24 hours

    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3',
      [token, expiresAt, email]
    );

    return token;
  }

  /**
   * Verify and use a reset token
   */
  async verifyResetToken(token: string): Promise<{ email: string; valid: boolean }> {
    const result = await pool.query(
      'SELECT email, reset_token_expires FROM users WHERE reset_token = $1',
      [token]
    );

    if (result.rows.length === 0) {
      return { email: '', valid: false };
    }

    const { email, reset_token_expires } = result.rows[0];
    const expiresAt = new Date(reset_token_expires);

    if (expiresAt < new Date()) {
      return { email, valid: false };
    }

    return { email, valid: true };
  }
}

export const authService = new AuthService();
