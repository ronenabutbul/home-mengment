import { Router } from 'express';
import { receiptService } from '../services/receipt.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { remult } from 'remult';
import { Receipt } from '../entities/Receipt';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

router.post('/create', async (req, res) => {
  try {
    const receipt = await receiptService.createReceipt(req.body);
    res.json(receipt);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const receiptRepo = remult.repo(Receipt);
    const receipt = await receiptRepo.findId(req.params.id);
    if (!receipt) {
      return res.status(404).json({ error: 'Receipt not found' });
    }
    res.json(receipt);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/number/:number', async (req, res) => {
  try {
    const number = parseInt(req.params.number);
    const receipt = await receiptService.getReceiptByNumber(number);
    if (!receipt) {
      return res.status(404).json({ error: 'Receipt not found' });
    }
    res.json(receipt);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const receipt = await receiptService.updateReceipt(req.params.id, req.body);
    res.json(receipt);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/pdf/:id', authMiddleware, async (req, res) => {
  try {
    const { pool } = require('../remult.config');
    const path = require('path');
    const fs = require('fs');
    const { pdfService } = require('../services/pdf.service');
    const { Receipt } = require('../entities/Receipt');
    
    // Get receipt data
    const receiptResult = await pool.query(
      'SELECT *, first_downloaded_at FROM receipts WHERE id = $1',
      [req.params.id]
    );
    
    if (receiptResult.rows.length === 0) {
      return res.status(404).json({ error: 'Receipt not found' });
    }
    
    const receiptRow = receiptResult.rows[0];
    const isFirstDownload = !receiptRow.first_downloaded_at;
    const isCopy = !isFirstDownload;
    
    // If first download, mark it
    if (isFirstDownload) {
      await pool.query(
        'UPDATE receipts SET first_downloaded_at = CURRENT_TIMESTAMP WHERE id = $1',
        [req.params.id]
      );
    }
    
    // Determine PDF path - original or copy
    const UPLOAD_DIR = process.env.UPLOAD_DIR || './server/uploads';
    let pdfPath: string;
    
    if (isCopy) {
      // For copy, use _copy suffix
      const pdfFileName = `receipt_${receiptRow.number}_copy.pdf`;
      pdfPath = path.join(UPLOAD_DIR, pdfFileName);
      
      // If copy doesn't exist, generate it
      if (!fs.existsSync(pdfPath)) {
      // Load receipt entity for PDF generation
      const receipt = new Receipt();
      receipt.id = receiptRow.id;
      receipt.number = receiptRow.number;
      receipt.apartmentId = receiptRow.apartment_id;
      receipt.amount = parseFloat(receiptRow.amount);
      receipt.date = new Date(receiptRow.date);
      receipt.description = receiptRow.description;
      receipt.periodMonth = receiptRow.period_month;
      receipt.periodYear = receiptRow.period_year;
      receipt.paymentPeriods = receiptRow.payment_periods ? (typeof receiptRow.payment_periods === 'string' ? JSON.parse(receiptRow.payment_periods) : receiptRow.payment_periods) : null;
      receipt.payerName = receiptRow.payer_name;
      receipt.payerIdNumber = receiptRow.payer_id_number;
      receipt.payerAddress = receiptRow.payer_address;
      receipt.payerPhone = receiptRow.payer_phone;
      receipt.payerEmail = receiptRow.payer_email;
      receipt.payerFromOwner = receiptRow.payer_from_owner;
      receipt.digitalSignature = receiptRow.digital_signature;
      receipt.paymentMethod = receiptRow.payment_method;
      receipt.paymentDate = receiptRow.payment_date ? new Date(receiptRow.payment_date) : undefined;
      receipt.paymentReference = receiptRow.payment_reference;
      
      // Generate copy PDF
      await pdfService.generateReceiptPDF(receipt, true);
    }
    } else {
      // For original, check if we have the original PDF path or need to use _original suffix
      if (receiptRow.pdf_path && fs.existsSync(receiptRow.pdf_path)) {
        // Use existing PDF path
        pdfPath = receiptRow.pdf_path;
      } else {
        // Try _original suffix
        const pdfFileName = `receipt_${receiptRow.number}_original.pdf`;
        pdfPath = path.join(UPLOAD_DIR, pdfFileName);
        
        // If original doesn't exist, generate it
        if (!fs.existsSync(pdfPath)) {
        // Load receipt entity for PDF generation
        const receipt = new Receipt();
        receipt.id = receiptRow.id;
        receipt.number = receiptRow.number;
        receipt.apartmentId = receiptRow.apartment_id;
        receipt.amount = parseFloat(receiptRow.amount);
        receipt.date = new Date(receiptRow.date);
        receipt.description = receiptRow.description;
        receipt.periodMonth = receiptRow.period_month;
        receipt.periodYear = receiptRow.period_year;
        receipt.paymentPeriods = receiptRow.payment_periods ? (typeof receiptRow.payment_periods === 'string' ? JSON.parse(receiptRow.payment_periods) : receiptRow.payment_periods) : null;
        receipt.payerName = receiptRow.payer_name;
        receipt.payerIdNumber = receiptRow.payer_id_number;
        receipt.payerAddress = receiptRow.payer_address;
        receipt.payerPhone = receiptRow.payer_phone;
        receipt.payerEmail = receiptRow.payer_email;
        receipt.payerFromOwner = receiptRow.payer_from_owner;
        receipt.digitalSignature = receiptRow.digital_signature;
        receipt.paymentMethod = receiptRow.payment_method;
        receipt.paymentDate = receiptRow.payment_date ? new Date(receiptRow.payment_date) : undefined;
        receipt.paymentReference = receiptRow.payment_reference;
        
          await pdfService.generateReceiptPDF(receipt, false);
        }
      }
    }
    
    // Send file with proper headers
    res.setHeader('Content-Type', 'application/pdf');
    const downloadFileName = isCopy ? `receipt_${receiptRow.number}_copy.pdf` : `receipt_${receiptRow.number}_original.pdf`;
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFileName}"`);
    res.sendFile(path.resolve(pdfPath));
  } catch (error: any) {
    console.error('Get PDF error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;

