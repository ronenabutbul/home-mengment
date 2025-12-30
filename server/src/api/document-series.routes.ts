import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { documentNumberingService } from '../services/document-numbering.service';
import { remult } from 'remult';
import { DocumentSeries } from '../entities/DocumentSeries';
import { isTreasurer, isAdmin } from '../utils/authorization';

const router = Router();

router.use(authMiddleware);
router.use((req, res, next) => {
  if (!isTreasurer() && !isAdmin()) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
});

// Get all series for committee
router.get('/', async (req, res) => {
  try {
    const series = await remult.repo(DocumentSeries).find();
    res.json(series);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Create new series
router.post('/', async (req, res) => {
  try {
    const series = await remult.repo(DocumentSeries).insert(req.body);
    res.json(series);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Verify numbering for a series
router.post('/verify', async (req, res) => {
  try {
    const result = await documentNumberingService.verifySeriesNumbering(
      req.body.businessId,
      req.body.committeeId,
      req.body.documentType,
      req.body.seriesName
    );
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;


