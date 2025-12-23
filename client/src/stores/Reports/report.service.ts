import axios from 'axios';
import {
  IApartmentsByMonthsReport,
  IOverdueReport,
  ISummaryReport,
  IMissingPaymentsReport,
  IOwnerReport,
  IBuildingReport,
  ICashflowReport
} from './report.interface';

const API_URL = '/api';

export class ReportService {
  async getApartmentsByMonths(
    year: number,
    startMonth?: number,
    endMonth?: number
  ): Promise<IApartmentsByMonthsReport> {
    const params: any = { year };
    if (startMonth) params.startMonth = startMonth;
    if (endMonth) params.endMonth = endMonth;
    
    const response = await axios.get(`${API_URL}/reports/apartments-by-months`, { params });
    return response.data;
  }

  async getOverdue(): Promise<IOverdueReport> {
    const response = await axios.get(`${API_URL}/reports/overdue`);
    return response.data;
  }

  async getSummary(startDate: string, endDate: string): Promise<ISummaryReport> {
    const response = await axios.get(`${API_URL}/reports/summary`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  async getMissing(): Promise<IMissingPaymentsReport> {
    const response = await axios.get(`${API_URL}/reports/missing`);
    return response.data;
  }

  async getOwner(ownerId: string): Promise<IOwnerReport> {
    const response = await axios.get(`${API_URL}/reports/owner/${ownerId}`);
    return response.data;
  }

  async getBuilding(month?: number, year?: number): Promise<IBuildingReport> {
    const params: any = {};
    if (month) params.month = month;
    if (year) params.year = year;
    const response = await axios.get(`${API_URL}/reports/building`, { params });
    return response.data;
  }

  async getCashflow(startDate: string, endDate: string): Promise<ICashflowReport> {
    const response = await axios.get(`${API_URL}/reports/cashflow`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  async exportToExcel(
    reportType: string,
    params: any = {}
  ): Promise<Blob> {
    let url = `${API_URL}/reports/${reportType}/export`;
    
    // Add query params
    const queryParams = new URLSearchParams();
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null) {
        queryParams.append(key, String(params[key]));
      }
    });
    
    if (queryParams.toString()) {
      url += `?${queryParams.toString()}`;
    }
    
    // Handle ownerId in path
    if (reportType === 'owner' && params.ownerId) {
      url = `${API_URL}/reports/owner/${params.ownerId}/export`;
      queryParams.delete('ownerId');
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }
    }
    
    const response = await axios.get(url, {
      responseType: 'blob'
    });
    return response.data;
  }
}

export const reportService = new ReportService();

