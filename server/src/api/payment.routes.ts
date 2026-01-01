import { Router } from 'express';
import { paymentService } from '../services/payment.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { remult } from 'remult';
import { Payment } from '../entities/Payment';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

router.post('/create', async (req, res) => {
  try {
    const payment = await paymentService.createPayment(req.body);
    res.json(payment);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/process', async (req, res) => {
  try {
    const result = await paymentService.processPayment(req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:id/complete', async (req, res) => {
  try {
    const { transactionId } = req.body;
    const payment = await paymentService.completePayment(req.params.id, transactionId);
    res.json(payment);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const paymentRepo = remult.repo(Payment);
    const payment = await paymentRepo.findId(req.params.id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    res.json(payment);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/overdue/list', async (req, res) => {
  try {
    const { apartmentId } = req.query;
    const payments = await paymentService.getOverduePayments(
      apartmentId as string | undefined
    );
    res.json(payments);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;











