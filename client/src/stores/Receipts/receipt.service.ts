import axios from 'axios';
import { IReceipt } from './receipt.interface';

const API_URL = '/api';

export class ReceiptService {

  async getAll(apartmentId?: string): Promise<IReceipt[]> {
    // Use custom endpoint to get receipts filtered by committee
    const response = await axios.get(`${API_URL}/committee/receipts`, {
      params: apartmentId ? { apartmentId } : {}
    });
    return response.data;
  }

  async getById(id: string): Promise<IReceipt> {
    const response = await axios.get(`${API_URL}/Receipts/${id}`);
    return response.data;
  }

  async create(data: Partial<IReceipt>): Promise<IReceipt> {
    const response = await axios.post(`${API_URL}/receipts/create`, {
      apartmentId: data.apartmentId,
      amount: data.amount,
      date: data.date,
      description: data.description,
      paymentPeriods: data.paymentPeriods,
      payerName: data.payerName,
      payerIdNumber: data.payerIdNumber,
      payerAddress: data.payerAddress,
      payerPhone: data.payerPhone,
      payerEmail: data.payerEmail,
      payerFromOwner: data.payerFromOwner,
      digitalSignature: data.digitalSignature,
      paymentMethod: data.paymentMethod,
      paymentDate: data.paymentDate,
      paymentReference: data.paymentReference,
      items: data.items,
      sendEmail: false
    });
    return response.data;
  }

  async update(id: string, data: Partial<IReceipt>): Promise<IReceipt> {
    const response = await axios.put(`${API_URL}/receipts/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Receipts/${id}`);
  }
}

export const receiptService = new ReceiptService();

