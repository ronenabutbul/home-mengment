import { Router } from 'express';
import { authService } from '../services/auth.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { generateToken } from '../utils/jwt';
import { pool } from '../remult.config';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    console.log('Register request:', { email, role });
    const user = await authService.register(email, password, role);
    console.log('User created:', user.id);
    
    // Generate token for auto-login after registration
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
    
    res.json({ 
      success: true, 
      userId: user.id,
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        language: user.language
      }
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    console.error('Error stack:', error.stack);
    const statusCode = error.message?.includes('already exists') ? 409 : 500;
    res.status(statusCode).json({ 
      error: error.message || 'Registration failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    console.log('[auth.routes] Login request:', { email: req.body?.email });
    
    if (!req.body || !req.body.email || !req.body.password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await authService.login(req.body);
    console.log('[auth.routes] Login successful:', { userId: result.user.id });
    res.json(result);
  } catch (error: any) {
    console.error('[auth.routes] Login error:', error);
    console.error('[auth.routes] Login error stack:', error.stack);
    console.error('[auth.routes] Login error details:', {
      message: error.message,
      code: error.code,
      name: error.name
    });
    
    // Return 500 for unexpected errors, 401 for authentication errors
    const statusCode = error.message?.includes('Invalid credentials') || 
                       error.message?.includes('not found') || 
                       error.message?.includes('inactive') 
                       ? 401 : 500;
    
    res.status(statusCode).json({ 
      error: error.message || 'Login failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.post('/otp/request', async (req, res) => {
  try {
    await authService.requestOTP(req.body.email);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/otp/verify', async (req, res) => {
  try {
    const result = await authService.verifyOTP(req.body);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

router.post('/change-password', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    await authService.changePassword(userId, req.body.oldPassword, req.body.newPassword);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    await authService.resetPassword(req.body.email, req.body.newPassword);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/request-reset', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const token = await authService.generateResetToken(email);
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    
    // Send reset email
    const { emailService } = require('../services/email.service');
    await emailService.sendPasswordReset(email, resetLink);
    
    res.json({ success: true, message: 'Reset link sent to email' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/reset-password-with-token', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    
    const { email, valid } = await authService.verifyResetToken(token);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }
    
    await authService.resetPassword(email, newPassword);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    console.log('[auth.routes] Get /me request started');
    console.log('[auth.routes] req.user:', JSON.stringify(req.user, null, 2));
    console.log('[auth.routes] req.user?.userId:', req.user?.userId);
    
    if (!req.user || !req.user.userId) {
      console.log('[auth.routes] No user in request');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const userId = req.user.userId;
    console.log('[auth.routes] Querying user with userId:', userId, 'type:', typeof userId);
    
    if (!pool) {
      console.error('[auth.routes] Database pool is not available');
      return res.status(500).json({ error: 'Database connection error' });
    }

    // Test database connection
    try {
      await pool.query('SELECT 1');
      console.log('[auth.routes] Database connection test successful');
    } catch (dbTestError: any) {
      console.error('[auth.routes] Database connection test failed:', dbTestError.message);
      return res.status(500).json({ error: 'Database connection error', details: dbTestError.message });
    }

    console.log('[auth.routes] Executing query...');
    // users.id is UUID, so we need to cast the parameter to UUID
    let result;
    try {
      // Try with UUID cast (users.id is UUID type)
      result = await pool.query(
        'SELECT id, email, role, owner_id, committee_id, language, is_active, created_at, updated_at FROM users WHERE id = $1::uuid',
        [userId]
      );
      console.log('[auth.routes] Query with UUID cast succeeded');
    } catch (queryError: any) {
      console.error('[auth.routes] Query with UUID cast failed:', queryError.message);
      // Try direct comparison (pg driver might auto-convert)
      try {
        result = await pool.query(
          'SELECT id, email, role, owner_id, committee_id, language, is_active, created_at, updated_at FROM users WHERE id = $1',
          [userId]
        );
        console.log('[auth.routes] Query with direct comparison succeeded');
      } catch (queryError2: any) {
        console.error('[auth.routes] Query with direct comparison also failed:', queryError2.message);
        // Try with text comparison as last resort
        try {
          result = await pool.query(
            'SELECT id, email, role, owner_id, committee_id, language, is_active, created_at, updated_at FROM users WHERE id::text = $1',
            [userId]
          );
          console.log('[auth.routes] Query with id::text succeeded');
        } catch (queryError3: any) {
          console.error('[auth.routes] All query attempts failed:', queryError3.message);
          throw queryError3;
        }
      }
    }
    
    console.log('[auth.routes] Query result:', result.rows.length, 'rows');
    
    if (result.rows.length === 0) {
      console.log('[auth.routes] User not found for userId:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    const user = result.rows[0];
    console.log('[auth.routes] Returning user data for:', user.email);
    
    const response = {
      id: user.id,
      email: user.email,
      role: user.role,
      ownerId: user.owner_id,
      committeeId: user.committee_id,
      language: user.language,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
    
    console.log('[auth.routes] Sending response');
    res.json(response);
  } catch (error: any) {
    console.error('[auth.routes] Get current user error:', error);
    console.error('[auth.routes] Get current user error stack:', error.stack);
    console.error('[auth.routes] Get current user error details:', {
      message: error.message,
      code: error.code,
      name: error.name,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table
    });
    res.status(500).json({ 
      error: error.message || 'Failed to get current user',
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        code: error.code,
        detail: error.detail
      } : undefined
    });
  }
});

export default router;

