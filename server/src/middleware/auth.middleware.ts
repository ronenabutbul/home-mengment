import { Request, Response, NextFunction } from 'express';
import { verifyToken, JWTPayload } from '../utils/jwt';
import { remult } from 'remult';
import { pool } from '../remult.config';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    if (!pool) {
      console.error('[auth.middleware] Database pool is not available');
      return res.status(500).json({ error: 'Database connection error' });
    }

    // Fetch user directly from database to avoid Remult context issues
    // users.id is UUID, so we need to cast the parameter to UUID
    let userResult;
    try {
      // Try with UUID cast (users.id is UUID type)
      userResult = await pool.query(
        'SELECT id, email, role, committee_id, is_active FROM users WHERE id = $1::uuid',
        [payload.userId]
      );
    } catch (queryError: any) {
      console.error('[auth.middleware] Query with UUID cast failed:', queryError.message);
      // Try direct comparison (pg driver might auto-convert)
      try {
        userResult = await pool.query(
          'SELECT id, email, role, committee_id, is_active FROM users WHERE id = $1',
          [payload.userId]
        );
      } catch (queryError2: any) {
        console.error('[auth.middleware] Query with direct comparison also failed:', queryError2.message);
        // Try with text comparison as last resort
        try {
          userResult = await pool.query(
            'SELECT id, email, role, committee_id, is_active FROM users WHERE id::text = $1',
            [payload.userId]
          );
        } catch (queryError3: any) {
          console.error('[auth.middleware] All query attempts failed:', queryError3.message);
          throw queryError3;
        }
      }
    }
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }
    
    const user = userResult.rows[0];
    
    if (!user.is_active) {
      return res.status(401).json({ error: 'User is inactive' });
    }

    // Store user info in request for Remult getUser function
    req.user = {
      ...payload,
      // Add user data to payload for Remult
      userData: {
        id: user.id,
        email: user.email,
        role: user.role,
        committeeId: user.committee_id
      }
    };

    next();
  } catch (error: any) {
    console.error('[auth.middleware] Authentication error:', error);
    console.error('[auth.middleware] Authentication error stack:', error.stack);
    console.error('[auth.middleware] Authentication error details:', {
      message: error.message,
      code: error.code,
      name: error.name,
      detail: error.detail
    });
    res.status(500).json({ 
      error: 'Authentication failed', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        // Fetch user data from database to include committeeId
        try {
          const userResult = await pool.query(
            'SELECT id, email, role, committee_id, is_active FROM users WHERE id = $1',
            [payload.userId]
          );
          
          if (userResult.rows.length > 0 && userResult.rows[0].is_active) {
            const user = userResult.rows[0];
            req.user = {
              ...payload,
              userData: {
                id: user.id,
                email: user.email,
                role: user.role,
                committeeId: user.committee_id
              }
            };
          } else {
            req.user = payload;
          }
        } catch (error) {
          // If database query fails, just use payload
          req.user = payload;
        }
      }
    }
    next();
  } catch (error) {
    next();
  }
}

