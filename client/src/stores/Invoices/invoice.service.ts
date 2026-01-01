import axios from 'axios';
import { IInvoice } from './invoice.interface';

const API_URL = '/api';

export class InvoiceService {
  async getAll(): Promise<IInvoice[]> {
    const response = await axios.get(`${API_URL}/invoices`);
    return response.data;
  }

  async getById(id: string): Promise<IInvoice> {
    const response = await axios.get(`${API_URL}/invoices/${id}`);
    return response.data;
  }

  async create(data: Partial<IInvoice>): Promise<IInvoice> {
    const response = await axios.post(`${API_URL}/invoices/create`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IInvoice>): Promise<IInvoice> {
    const response = await axios.put(`${API_URL}/invoices/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/invoices/${id}`);
  }

  async generatePDF(id: string): Promise<string> {
    const response = await axios.get(`${API_URL}/invoices/generate-pdf/${id}`);
    return response.data.pdfPath;
  }

  async previewInvoice(id: string, documentType: string = 'invoice'): Promise<any> {
    const response = await axios.post(`${API_URL}/invoices/${id}/preview`, { documentType });
    return response.data;
  }

  async generatePDFNew(id: string, documentType: string = 'invoice'): Promise<Blob> {
    const response = await axios.post(
      `${API_URL}/invoices/${id}/generate-pdf`,
      { documentType },
      { responseType: 'blob' }
    );
    return response.data;
  }

  async sendByEmail(id: string, documentType: string, email: string, subject?: string, message?: string): Promise<void> {
    await axios.post(`${API_URL}/invoices/${id}/send-email`, {
      documentType,
      email,
      subject,
      message
    });
  }
}

export const invoiceService = new InvoiceService();




