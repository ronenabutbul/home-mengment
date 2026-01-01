import axios from 'axios';
import { IDocumentPayment, PaymentMethod, PaymentDetails } from './document-payment.interface';

const API_URL = '/api';

export interface CreatePaymentData {
  documentId: string;
  documentType: string;
  paymentMethod: PaymentMethod;
  amount: number;
  paymentDate?: Date;
  paymentDetails: PaymentDetails;
}

export class DocumentPaymentService {
  async getByDocument(documentId: string, documentType: string): Promise<IDocumentPayment[]> {
    const response = await axios.get(`${API_URL}/document-payments/${documentId}`, {
      params: { documentType }
    });
    return response.data;
  }

  async create(data: CreatePaymentData): Promise<IDocumentPayment> {
    const response = await axios.post(`${API_URL}/document-payments`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/document-payments/${id}`);
  }
}

export const documentPaymentService = new DocumentPaymentService();

