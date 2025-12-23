import axios from 'axios';
import { IPayment } from './payment.interface';

const API_URL = '/api';

export class PaymentService {

  async getAll(apartmentId?: string): Promise<IPayment[]> {
    const response = await axios.get(`${API_URL}/Payments`, {
      params: apartmentId ? { apartmentId } : {}
    });
    return response.data;
  }

  async getById(id: string): Promise<IPayment> {
    const response = await axios.get(`${API_URL}/Payments/${id}`);
    return response.data;
  }

  async create(data: Partial<IPayment>): Promise<IPayment> {
    const response = await axios.post(`${API_URL}/payments/create`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IPayment>): Promise<IPayment> {
    const response = await axios.put(`${API_URL}/Payments/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Payments/${id}`);
  }
}

export const paymentService = new PaymentService();

