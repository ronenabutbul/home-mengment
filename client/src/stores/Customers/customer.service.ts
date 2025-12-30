import axios from 'axios';
import { ICustomer } from './customer.interface';

const API_URL = '/api';

export class CustomerService {
  async getAll(): Promise<ICustomer[]> {
    const response = await axios.get(`${API_URL}/Customers`);
    return response.data;
  }

  async getById(id: string): Promise<ICustomer> {
    const response = await axios.get(`${API_URL}/Customers/${id}`);
    return response.data;
  }

  async create(data: Partial<ICustomer>): Promise<ICustomer> {
    const response = await axios.post(`${API_URL}/Customers`, data);
    return response.data;
  }

  async update(id: string, data: Partial<ICustomer>): Promise<ICustomer> {
    const response = await axios.put(`${API_URL}/Customers/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Customers/${id}`);
  }
}

export const customerService = new CustomerService();



