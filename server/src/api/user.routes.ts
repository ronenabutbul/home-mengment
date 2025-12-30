import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { pool } from '../remult.config';
import { businessService } from '../services/business.service';

const router = Router();

/**
 * GET /api/user/committees
 * Get all committees associated with the current user
 * Includes:
 * 1. Committees where user is a member (via user_committees)
 * 2. Committees where user is an owner (via owner -> apartment -> building -> committee)
 */
router.get('/committees', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;

    // Get committees where user is a member (via user_committees)
    const memberCommittees = await pool.query(
      `SELECT 
        c.*,
        uc.role as user_role,
        uc.is_active as user_committee_active,
        'member' as association_type
       FROM committees c
       INNER JOIN user_committees uc ON c.id = uc.committee_id
       WHERE uc.user_id = $1 AND uc.is_active = true`,
      [userId]
    );

    // Get committees where user is an owner (via owner -> apartment -> building -> committee)
    const ownerCommittees = await pool.query(
      `SELECT DISTINCT
        c.*,
        'Owner' as user_role,
        true as user_committee_active,
        'owner' as association_type
       FROM committees c
       INNER JOIN buildings b ON c.id = b.committee_id
       INNER JOIN apartments a ON b.id = a.building_id
       INNER JOIN owners o ON a.owner_id = o.id
       INNER JOIN users u ON o.id = u.owner_id
       WHERE u.id = $1`,
      [userId]
    );

    // Combine and deduplicate (in case user is both member and owner)
    const allCommittees = new Map();
    
    // Add member committees
    memberCommittees.rows.forEach((row: any) => {
      allCommittees.set(row.id, row);
    });
    
    // Add owner committees (only if not already added as member)
    ownerCommittees.rows.forEach((row: any) => {
      if (!allCommittees.has(row.id)) {
        allCommittees.set(row.id, row);
      }
    });

    // Convert to array and sort by created_at
    const result = Array.from(allCommittees.values()).sort((a: any, b: any) => {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching user committees:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch user committees' });
  }
});

/**
 * PATCH /api/user/current-committee
 * Update the current committee for the user
 */
router.patch('/current-committee', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { committeeId } = req.body;

    if (!committeeId) {
      return res.status(400).json({ error: 'Committee ID is required' });
    }

    // Verify that the user has access to this committee
    // Check if user is a member (via user_committees)
    const memberCheck = await pool.query(
      'SELECT id FROM user_committees WHERE user_id = $1 AND committee_id = $2 AND is_active = true',
      [userId, committeeId]
    );

    // Check if user is an owner (via owner -> apartment -> building -> committee)
    const ownerCheck = await pool.query(
      `SELECT DISTINCT c.id
       FROM committees c
       INNER JOIN buildings b ON c.id = b.committee_id
       INNER JOIN apartments a ON b.id = a.building_id
       INNER JOIN owners o ON a.owner_id = o.id
       INNER JOIN users u ON o.id = u.owner_id
       WHERE u.id = $1 AND c.id = $2`,
      [userId, committeeId]
    );

    if (memberCheck.rows.length === 0 && ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'User does not have access to this committee' });
    }

    // Update the current_committee_id in users table
    await pool.query(
      'UPDATE users SET current_committee_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [committeeId, userId]
    );

    res.json({ success: true, committeeId });
  } catch (error: any) {
    console.error('Error updating current committee:', error);
    res.status(500).json({ error: error.message || 'Failed to update current committee' });
  }
});

/**
 * GET /api/user/businesses
 * Get all businesses associated with the current user
 */
router.get('/businesses', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const businesses = await businessService.getUserBusinesses(userId);
    res.json(businesses);
  } catch (error: any) {
    console.error('Error fetching user businesses:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch user businesses' });
  }
});

/**
 * PATCH /api/user/current-business
 * Update the current business for the user
 */
router.patch('/current-business', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { businessId } = req.body;

    await businessService.setCurrentBusiness(userId, businessId || null);
    res.json({ success: true, businessId });
  } catch (error: any) {
    console.error('Error updating current business:', error);
    res.status(500).json({ error: error.message || 'Failed to update current business' });
  }
});

export default router;

