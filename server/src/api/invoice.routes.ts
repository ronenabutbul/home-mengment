import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { invoiceService } from '../services/invoice.service';
import { remult } from 'remult';
import { Invoice } from '../entities/Invoice';

const router = Router();

router.use(authMiddleware);

// Create invoice
router.post('/create', async (req, res) => {
  try {
    const invoice = await invoiceService.createInvoice(req.body);
    res.json(invoice);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Generate PDF
router.get('/generate-pdf/:id', async (req, res) => {
  try {
    const pdfPath = await invoiceService.generateInvoicePDF(req.params.id);
    res.json({ pdfPath });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;



