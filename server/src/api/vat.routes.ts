import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { vatService } from '../services/vat.service';
import { isTreasurer, isAdmin } from '../utils/authorization';

const router = Router();

router.use(authMiddleware);
router.use((req, res, next) => {
  if (!isTreasurer() && !isAdmin()) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
});

// Generate VAT return
router.post('/generate-return', async (req, res) => {
  try {
    const vatReturn = await vatService.generateVATReturn(
      req.body.committeeId,
      req.body.period
    );
    res.json(vatReturn);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;




