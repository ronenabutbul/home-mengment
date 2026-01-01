import { Router } from 'express';
import { taxComplianceService } from '../services/tax-compliance.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { isTreasurer, isAdmin } from '../utils/authorization';

const router = Router();

// All routes require authentication and treasurer/admin role
router.use(authMiddleware);
router.use((req, res, next) => {
  if (!isTreasurer() && !isAdmin()) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
});

router.get('/verify-sequential', async (req, res) => {
  try {
    const result = await taxComplianceService.verifySequentialNumbering();
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/receipt-range', async (req, res) => {
  try {
    const startDate = new Date(req.query.startDate as string);
    const endDate = new Date(req.query.endDate as string);
    const result = await taxComplianceService.getReceiptRange(startDate, endDate);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/tax-report', async (req, res) => {
  try {
    const startDate = new Date(req.query.startDate as string);
    const endDate = new Date(req.query.endDate as string);
    const report = await taxComplianceService.generateTaxReport(startDate, endDate);
    res.json(report);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/check-pdfs', async (req, res) => {
  try {
    const result = await taxComplianceService.checkReceiptPDFs();
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;











