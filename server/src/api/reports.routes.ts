import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { pool } from '../remult.config';
import { reportsService } from '../services/reports.service';
import { excelExportService } from '../services/excel-export.service';

const router = Router();

// Helper function to get user's committee ID
async function getUserCommitteeId(userId: string): Promise<string | null> {
  const result = await pool.query(
    'SELECT committee_id FROM users WHERE id = $1',
    [userId]
  );
  return result.rows.length > 0 ? result.rows[0].committee_id : null;
}

// Get apartments by months report
router.get('/apartments-by-months', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const year = parseInt(req.query.year as string) || new Date().getFullYear();
    const startMonth = req.query.startMonth ? parseInt(req.query.startMonth as string) : undefined;
    const endMonth = req.query.endMonth ? parseInt(req.query.endMonth as string) : undefined;

    const report = await reportsService.getApartmentsByMonthsReport(
      committeeId,
      year,
      startMonth,
      endMonth
    );

    res.json(report);
  } catch (error: any) {
    console.error('Get apartments by months report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get overdue payments report
router.get('/overdue', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const report = await reportsService.getOverdueReport(committeeId);
    res.json(report);
  } catch (error: any) {
    console.error('Get overdue report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get summary report
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const startDate = req.query.startDate 
      ? new Date(req.query.startDate as string)
      : new Date(new Date().getFullYear(), 0, 1); // Start of current year
    const endDate = req.query.endDate 
      ? new Date(req.query.endDate as string)
      : new Date(); // Today

    const report = await reportsService.getSummaryReport(committeeId, startDate, endDate);
    res.json(report);
  } catch (error: any) {
    console.error('Get summary report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get missing payments report
router.get('/missing', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const report = await reportsService.getMissingPaymentsReport(committeeId);
    res.json(report);
  } catch (error: any) {
    console.error('Get missing payments report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get owner report
router.get('/owner/:ownerId', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const { ownerId } = req.params;
    const report = await reportsService.getOwnerReport(committeeId, ownerId);
    res.json(report);
  } catch (error: any) {
    console.error('Get owner report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get building report
router.get('/building', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const month = req.query.month ? parseInt(req.query.month as string) : undefined;
    const year = req.query.year ? parseInt(req.query.year as string) : undefined;

    const report = await reportsService.getBuildingReport(committeeId, month, year);
    res.json(report);
  } catch (error: any) {
    console.error('Get building report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Get cashflow report
router.get('/cashflow', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const startDate = req.query.startDate 
      ? new Date(req.query.startDate as string)
      : new Date(new Date().getFullYear(), 0, 1); // Start of current year
    const endDate = req.query.endDate 
      ? new Date(req.query.endDate as string)
      : new Date(); // Today

    const report = await reportsService.getCashflowReport(committeeId, startDate, endDate);
    res.json(report);
  } catch (error: any) {
    console.error('Get cashflow report error:', error);
    res.status(500).json({ error: error.message || 'Failed to get report' });
  }
});

// Export endpoints
router.get('/apartments-by-months/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const year = parseInt(req.query.year as string) || new Date().getFullYear();
    const startMonth = req.query.startMonth ? parseInt(req.query.startMonth as string) : undefined;
    const endMonth = req.query.endMonth ? parseInt(req.query.endMonth as string) : undefined;

    const report = await reportsService.getApartmentsByMonthsReport(
      committeeId,
      year,
      startMonth,
      endMonth
    );

    excelExportService.exportApartmentsByMonths(report, res, `apartments-by-months-${year}.xlsx`);
  } catch (error: any) {
    console.error('Export apartments by months error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/overdue/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const report = await reportsService.getOverdueReport(committeeId);
    excelExportService.exportOverdue(report, res, 'overdue-payments.xlsx');
  } catch (error: any) {
    console.error('Export overdue error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/summary/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const startDate = req.query.startDate 
      ? new Date(req.query.startDate as string)
      : new Date(new Date().getFullYear(), 0, 1);
    const endDate = req.query.endDate 
      ? new Date(req.query.endDate as string)
      : new Date();

    const report = await reportsService.getSummaryReport(committeeId, startDate, endDate);
    excelExportService.exportSummary(report, res, 'summary-report.xlsx');
  } catch (error: any) {
    console.error('Export summary error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/missing/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const report = await reportsService.getMissingPaymentsReport(committeeId);
    excelExportService.exportMissing(report, res, 'missing-payments.xlsx');
  } catch (error: any) {
    console.error('Export missing error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/owner/:ownerId/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const { ownerId } = req.params;
    const report = await reportsService.getOwnerReport(committeeId, ownerId);
    excelExportService.exportOwner(report, res, `owner-report-${ownerId}.xlsx`);
  } catch (error: any) {
    console.error('Export owner error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/building/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const month = req.query.month ? parseInt(req.query.month as string) : undefined;
    const year = req.query.year ? parseInt(req.query.year as string) : undefined;

    const report = await reportsService.getBuildingReport(committeeId, month, year);
    excelExportService.exportBuilding(report, res, 'building-report.xlsx');
  } catch (error: any) {
    console.error('Export building error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

router.get('/cashflow/export', authMiddleware, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const committeeId = await getUserCommitteeId(userId);
    
    if (!committeeId) {
      return res.status(403).json({ error: 'No committee linked to user' });
    }

    const startDate = req.query.startDate 
      ? new Date(req.query.startDate as string)
      : new Date(new Date().getFullYear(), 0, 1);
    const endDate = req.query.endDate 
      ? new Date(req.query.endDate as string)
      : new Date();

    const report = await reportsService.getCashflowReport(committeeId, startDate, endDate);
    excelExportService.exportCashflow(report, res, 'cashflow-report.xlsx');
  } catch (error: any) {
    console.error('Export cashflow error:', error);
    res.status(500).json({ error: error.message || 'Failed to export report' });
  }
});

export default router;

