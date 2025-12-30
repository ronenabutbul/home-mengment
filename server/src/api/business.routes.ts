import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { businessService } from '../services/business.service';
import { BusinessRole } from '../entities/BusinessRole';

const router = Router();

/**
 * POST /api/business
 * Create a new business
 */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const businessData = req.body;

    if (!businessData.name || !businessData.type) {
      return res.status(400).json({ error: 'Business name and type are required' });
    }

    const business = await businessService.createBusiness(userId, businessData);
    res.status(201).json(business);
  } catch (error: any) {
    console.error('[business.routes] Error creating business:', error);
    console.error('[business.routes] Error stack:', error.stack);
    console.error('[business.routes] Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table
    });
    res.status(500).json({ 
      error: error.message || 'Failed to create business',
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        code: error.code,
        detail: error.detail
      } : undefined
    });
  }
});

/**
 * GET /api/business
 * Get all businesses for the current user
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const businesses = await businessService.getUserBusinesses(userId);
    res.json(businesses);
  } catch (error: any) {
    console.error('[business.routes] Error fetching businesses:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch businesses' });
  }
});

/**
 * GET /api/business/:id
 * Get a specific business by ID
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    console.log('[business.routes] Getting business by ID:', id, 'for user:', userId);

    const businesses = await businessService.getUserBusinesses(userId);
    console.log('[business.routes] Found businesses:', businesses.length);
    
    const business = businesses.find(b => b.id === id);

    if (!business) {
      console.log('[business.routes] Business not found for user');
      return res.status(404).json({ error: 'Business not found' });
    }

    console.log('[business.routes] Returning business:', business.id);
    res.json(business);
  } catch (error: any) {
    console.error('[business.routes] Error fetching business:', error);
    console.error('[business.routes] Error stack:', error.stack);
    console.error('[business.routes] Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table
    });
    res.status(500).json({ 
      error: error.message || 'Failed to fetch business',
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        code: error.code,
        detail: error.detail
      } : undefined
    });
  }
});

/**
 * PUT /api/business/:id
 * Update a business
 */
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const updateData = req.body;

    const business = await businessService.updateBusiness(id, userId, updateData);
    res.json(business);
  } catch (error: any) {
    console.error('[business.routes] Error updating business:', error);
    if (error.message?.includes('Unauthorized')) {
      return res.status(403).json({ error: error.message });
    }
    res.status(500).json({ error: error.message || 'Failed to update business' });
  }
});

/**
 * POST /api/business/:id/users
 * Add a user to a business
 */
router.post('/:id/users', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const adminUserId = req.user!.userId;
    const { userId, role } = req.body;

    if (!userId || !role) {
      return res.status(400).json({ error: 'userId and role are required' });
    }

    if (!Object.values(BusinessRole).includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    await businessService.addUserToBusiness(id, adminUserId, userId, role);
    res.status(201).json({ message: 'User added to business successfully' });
  } catch (error: any) {
    console.error('[business.routes] Error adding user to business:', error);
    if (error.message?.includes('Unauthorized')) {
      return res.status(403).json({ error: error.message });
    }
    res.status(500).json({ error: error.message || 'Failed to add user to business' });
  }
});

/**
 * DELETE /api/business/:id/users/:userId
 * Remove a user from a business
 */
router.delete('/:id/users/:userId', authMiddleware, async (req, res) => {
  try {
    const { id, userId: targetUserId } = req.params;
    const adminUserId = req.user!.userId;

    await businessService.removeUserFromBusiness(id, adminUserId, targetUserId);
    res.json({ message: 'User removed from business successfully' });
  } catch (error: any) {
    console.error('[business.routes] Error removing user from business:', error);
    if (error.message?.includes('Unauthorized')) {
      return res.status(403).json({ error: error.message });
    }
    res.status(500).json({ error: error.message || 'Failed to remove user from business' });
  }
});

// Note: Setting current business is handled in /api/user/current-business (user.routes.ts)

export default router;
