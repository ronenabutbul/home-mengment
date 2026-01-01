import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { invoiceService } from '../services/invoice.service';
import { documentService } from '../services/document.service';
import { remult } from 'remult';
import { Invoice } from '../entities/Invoice';
import { isAuthenticated } from '../utils/authorization';

const router = Router();

router.use(authMiddleware);

// Create invoice
router.post('/create', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const invoice = await invoiceService.createInvoice(req.body);
    res.json(invoice);
  } catch (error: any) {
    console.error('Error creating invoice:', error);
    res.status(400).json({ error: error.message });
  }
});

// Get document preview
router.post('/:id/preview', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { documentType } = req.body;

    if (!documentType) {
      return res.status(400).json({ error: 'documentType is required' });
    }

    const preview = await documentService.getDocumentPreview(id, documentType);
    res.json(preview);
  } catch (error: any) {
    console.error('Error getting preview:', error);
    res.status(400).json({ error: error.message });
  }
});

// Generate PDF
router.post('/:id/generate-pdf', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { documentType } = req.body;

    if (!documentType) {
      return res.status(400).json({ error: 'documentType is required' });
    }

    const pdfBuffer = await documentService.generateDocumentPDF(id, documentType);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="document-${id}.pdf"`);
    res.send(pdfBuffer);
  } catch (error: any) {
    console.error('Error generating PDF:', error);
    res.status(400).json({ error: error.message });
  }
});

// Send document by email
router.post('/:id/send-email', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { documentType, email, subject, message } = req.body;

    if (!documentType || !email) {
      return res.status(400).json({ error: 'documentType and email are required' });
    }

    await documentService.sendDocumentByEmail(id, documentType, email, subject, message);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error sending email:', error);
    res.status(400).json({ error: error.message });
  }
});

// Generate PDF (legacy endpoint for backward compatibility)
router.get('/generate-pdf/:id', async (req, res) => {
  try {
    if (!isAuthenticated()) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const pdfPath = await invoiceService.generateInvoicePDF(req.params.id);
    res.json({ pdfPath });
  } catch (error: any) {
    console.error('Error generating PDF:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;




