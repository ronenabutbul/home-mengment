import { makeAutoObservable, runInAction } from 'mobx';
import { reportService } from './report.service';
import {
  IApartmentsByMonthsReport,
  IOverdueReport,
  ISummaryReport,
  IMissingPaymentsReport,
  IOwnerReport,
  IBuildingReport,
  ICashflowReport
} from './report.interface';

export type ReportType = 
  | 'apartments-by-months'
  | 'overdue'
  | 'summary'
  | 'missing'
  | 'owner'
  | 'building'
  | 'cashflow';

export class ReportStore {
  currentReportType: ReportType | null = null;
  reportData: any = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadReport(reportType: ReportType, params: any = {}) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
      this.currentReportType = reportType;
    });

    try {
      let data: any;
      
      switch (reportType) {
        case 'apartments-by-months':
          data = await reportService.getApartmentsByMonths(
            params.year || new Date().getFullYear(),
            params.startMonth,
            params.endMonth
          );
          break;
        case 'overdue':
          data = await reportService.getOverdue();
          break;
        case 'summary':
          data = await reportService.getSummary(
            params.startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
            params.endDate || new Date().toISOString().split('T')[0]
          );
          break;
        case 'missing':
          data = await reportService.getMissing();
          break;
        case 'owner':
          if (!params.ownerId) {
            throw new Error('Owner ID is required');
          }
          data = await reportService.getOwner(params.ownerId);
          break;
        case 'building':
          data = await reportService.getBuilding(
            params.month,
            params.year
          );
          break;
        case 'cashflow':
          data = await reportService.getCashflow(
            params.startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
            params.endDate || new Date().toISOString().split('T')[0]
          );
          break;
        default:
          throw new Error(`Unknown report type: ${reportType}`);
      }

      runInAction(() => {
        this.reportData = data;
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load report';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async exportToExcel(reportType: ReportType, params: any = {}) {
    try {
      const blob = await reportService.exportToExcel(reportType, params);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      throw new Error(error.response?.data?.error || error.message || 'Failed to export report');
    }
  }

  clearReport() {
    runInAction(() => {
      this.currentReportType = null;
      this.reportData = null;
      this.error = null;
    });
  }
}

export const reportStore = new ReportStore();

