import axios from 'axios';
import { IVATReturn } from './vat.interface';

const API_URL = '/api';

export class VATService {
  async getAll(): Promise<IVATReturn[]> {
    const response = await axios.get(`${API_URL}/VATReturns`);
    return response.data;
  }

  async getById(id: string): Promise<IVATReturn> {
    const response = await axios.get(`${API_URL}/VATReturns/${id}`);
    return response.data;
  }

  async generateReturn(businessId: string, period: {
    type: 'monthly' | 'bi_monthly' | 'quarterly';
    month?: number;
    year: number;
    quarter?: number;
  }): Promise<IVATReturn> {
    const response = await axios.post(`${API_URL}/vat/generate-return`, {
      businessId,
      period
    });
    return response.data;
  }

  async update(id: string, data: Partial<IVATReturn>): Promise<IVATReturn> {
    const response = await axios.put(`${API_URL}/VATReturns/${id}`, data);
    return response.data;
  }
}

export const vatService = new VATService();


