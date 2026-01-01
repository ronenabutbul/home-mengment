import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { allocationNumberService } from '../services/allocation-number.service';
import { remult } from 'remult';
import { AllocationNumber } from '../entities/AllocationNumber';
import { isTreasurer, isAdmin, isBusinessMember, getUserBusinessId, isAuthenticated } from '../utils/authorization';

const router = Router();

router.use(authMiddleware);
// Authorization will be handled by entity's allowApiRead and apiPrefilter
// No need for additional middleware check here

// Get all allocation numbers for business
router.get('/', async (req, res) => {
  try {
    // Use Remult's API which will apply apiPrefilter automatically
    const allocations = await remult.repo(AllocationNumber).find();
    res.json(allocations);
  } catch (error: any) {
    console.error('Error fetching allocation numbers:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create new allocation number
router.post('/', async (req, res) => {
  try {
    // Validate format
    const validation = allocationNumberService.validateAllocationNumberFormat(
      req.body.allocationNumber
    );
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const allocation = await allocationNumberService.createAllocationNumber(req.body);
    res.json(allocation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get available allocation number
router.get('/available', async (req, res) => {
  try {
    const allocation = await allocationNumberService.getAvailableAllocationNumber(
      req.query.businessId as string,
      req.query.invoiceId as string | undefined
    );
    res.json(allocation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;


