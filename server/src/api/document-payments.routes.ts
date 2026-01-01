import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { documentPaymentService } from '../services/document-payment.service';
import { isAuthenticated } from '../utils/authorization';

const router = Router();

router.use(authMiddleware);

// Create payment
router.post('/', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const payment = await documentPaymentService.createPayment(req.body);
    res.json(payment);
  } catch (error: any) {
    console.error('Error creating payment:', error);
    res.status(400).json({ error: error.message });
  }
});

// Get payments for a document
router.get('/:documentId', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { documentId } = req.params;
    const { documentType } = req.query;

    if (!documentType || typeof documentType !== 'string') {
      return res.status(400).json({ error: 'documentType is required' });
    }

    const payments = await documentPaymentService.getPaymentsByDocument(
      documentId,
      documentType
    );
    res.json(payments);
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    res.status(400).json({ error: error.message });
  }
});

// Delete payment
router.delete('/:id', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await documentPaymentService.deletePayment(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting payment:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;

