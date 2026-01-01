import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { pool } from '../remult.config';
import { remult } from 'remult';
import { Owner } from '../entities/Owner';
import { User } from '../entities/User';

const router = Router();

// Update owner details (only the owner themselves can update)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const ownerId = req.params.id;
    const userId = req.user!.userId;

    // Verify that the user is the owner of this owner record
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userOwnerId = userResult.rows[0].owner_id;
    if (userOwnerId !== ownerId) {
      return res.status(403).json({ error: 'You can only update your own details' });
    }

    const { name, email, phone, idNumber, preferredLanguage } = req.body;

    // Update owner
    await pool.query(
      `UPDATE owners 
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           id_number = COALESCE($4, id_number),
           preferred_language = COALESCE($5, preferred_language),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [name, email, phone, idNumber, preferredLanguage, ownerId]
    );

    // If email was updated, also update user email
    if (email) {
      await pool.query(
        'UPDATE users SET email = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [email, userId]
      );
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Update owner error:', error);
    res.status(500).json({ error: error.message || 'Failed to update owner' });
  }
});

// Update user details (email and language)
router.put('/user/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.params.id;
    const currentUserId = req.user!.userId;

    // Verify that the user is updating themselves
    if (userId !== currentUserId) {
      return res.status(403).json({ error: 'You can only update your own details' });
    }

    const { email, language } = req.body;

    const updateFields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex++}`);
      values.push(email);
    }

    if (language !== undefined) {
      updateFields.push(`language = $${paramIndex++}`);
      values.push(language);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(userId);

    await pool.query(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );

    // If email was updated and user has owner, update owner email too
    if (email) {
      const userResult = await pool.query(
        'SELECT owner_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length > 0 && userResult.rows[0].owner_id) {
        await pool.query(
          'UPDATE owners SET email = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [email, userResult.rows[0].owner_id]
        );
      }
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Update user error:', error);
    res.status(500).json({ error: error.message || 'Failed to update user' });
  }
});

export default router;





