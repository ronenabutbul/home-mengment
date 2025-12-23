import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { receiptService } from '../services/receipt.service';
import { remult } from 'remult';

const router = Router();

// Create receipt endpoint
router.post('/create', authMiddleware, async (req, res) => {
  try {
      console.log('Creating receipt with data:', JSON.stringify(req.body, null, 2));
      
      // Validate required fields
      if (!req.body.apartmentId) {
        return res.status(400).json({ error: 'apartmentId is required' });
      }
      if (!req.body.date) {
        return res.status(400).json({ error: 'date is required' });
      }
      
      // Validate that either amount or items are provided
      if (!req.body.amount && (!req.body.items || req.body.items.length === 0)) {
        return res.status(400).json({ error: 'Either amount or items are required' });
      }

      // Fix date - if it's a string, parse it correctly
      let receiptDate: Date;
      if (typeof req.body.date === 'string') {
        // If date is in format YYYY-MM-DD or ISO format, parse it
        const dateStr = req.body.date.split('T')[0]; // Get YYYY-MM-DD part
        receiptDate = new Date(dateStr + 'T00:00:00');
      } else {
        receiptDate = new Date(req.body.date);
      }
      
      // Handle payment date
      let paymentDate: Date | undefined;
      if (req.body.paymentDate) {
        if (typeof req.body.paymentDate === 'string') {
          const dateStr = req.body.paymentDate.split('T')[0];
          paymentDate = new Date(dateStr + 'T00:00:00');
        } else {
          paymentDate = new Date(req.body.paymentDate);
        }
      }

      const receipt = await receiptService.createReceipt({
        apartmentId: req.body.apartmentId,
        amount: req.body.amount ? parseFloat(req.body.amount) : undefined,
        date: receiptDate,
        description: req.body.description,
        paymentPeriods: req.body.paymentPeriods,
        payerName: req.body.payerName,
        payerIdNumber: req.body.payerIdNumber,
        payerAddress: req.body.payerAddress,
        payerPhone: req.body.payerPhone,
        payerEmail: req.body.payerEmail,
        payerFromOwner: req.body.payerFromOwner,
        digitalSignature: req.body.digitalSignature,
        paymentMethod: req.body.paymentMethod,
        paymentDate: paymentDate,
        paymentReference: req.body.paymentReference,
        items: req.body.items,
        sendEmail: req.body.sendEmail || false
      });

      // Ensure receipt is a plain object for JSON serialization
      const receiptResponse = JSON.parse(JSON.stringify(receipt));
      res.json(receiptResponse);
    } catch (error: any) {
      console.error('Create receipt error:', error);
      console.error('Error stack:', error.stack);
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({ 
        error: error.message || 'Failed to create receipt',
      details: error.details || error
    });
  }
});

export default router;

