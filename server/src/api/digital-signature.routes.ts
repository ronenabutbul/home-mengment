import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { digitalSignatureService } from '../services/digital-signature.service';
import { pool } from '../remult.config';

const router = Router();

// GET /api/digital-signature/public-key
router.get('/public-key', authMiddleware, (req, res) => {
  try {
    const publicKey = digitalSignatureService.getPublicKey();
    res.json({ publicKey: Buffer.from(publicKey).toString('base64') });
  } catch (error: any) {
    console.error('Get public key error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/digital-signature/verify/:receiptId
router.post('/verify/:receiptId', authMiddleware, async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    // Get receipt from database
    const result = await pool.query(
      `SELECT r.*, 
              json_agg(
                json_build_object(
                  'description', ri.description,
                  'quantity', ri.quantity,
                  'unitPrice', ri.unit_price,
                  'sku', ri.sku
                )
              ) FILTER (WHERE ri.id IS NOT NULL) as items
       FROM receipts r
       LEFT JOIN receipt_items ri ON r.id = ri.receipt_id
       WHERE r.id = $1
       GROUP BY r.id`,
      [receiptId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    const receipt = result.rows[0];
    
    // Prepare receipt data for verification
    const receiptData = {
      number: receipt.number,
      apartmentId: receipt.apartment_id,
      amount: parseFloat(receipt.amount),
      date: receipt.date.toISOString().split('T')[0],
      payerName: receipt.payer_name || undefined,
      payerIdNumber: receipt.payer_id_number || undefined,
      description: receipt.description || undefined,
      items: receipt.items || []
    };

    // Verify signature
    const verifyResult = digitalSignatureService.verifySignature(
      receiptData,
      receipt.digital_signature,
      receipt.signature_public_key
    );

    res.json(verifyResult);
  } catch (error: any) {
    console.error('Verify signature error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;











