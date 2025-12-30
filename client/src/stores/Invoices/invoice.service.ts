import axios from 'axios';
import { IInvoice } from './invoice.interface';

const API_URL = '/api';

export class InvoiceService {
  async getAll(): Promise<IInvoice[]> {
    const response = await axios.get(`${API_URL}/Invoices`);
    return response.data;
  }

  async getById(id: string): Promise<IInvoice> {
    const response = await axios.get(`${API_URL}/Invoices/${id}`);
    return response.data;
  }

  async create(data: Partial<IInvoice>): Promise<IInvoice> {
    const response = await axios.post(`${API_URL}/invoices/create`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IInvoice>): Promise<IInvoice> {
    const response = await axios.put(`${API_URL}/Invoices/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Invoices/${id}`);
  }

  async generatePDF(id: string): Promise<string> {
    const response = await axios.get(`${API_URL}/invoices/generate-pdf/${id}`);
    return response.data.pdfPath;
  }
}

export const invoiceService = new InvoiceService();



