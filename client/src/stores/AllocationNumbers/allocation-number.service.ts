import axios from 'axios';
import { IAllocationNumber } from './allocation-number.interface';

const API_URL = '/api';

export class AllocationNumberService {
  async getAll(): Promise<IAllocationNumber[]> {
    const response = await axios.get(`${API_URL}/AllocationNumbers`);
    return response.data;
  }

  async getById(id: string): Promise<IAllocationNumber> {
    const response = await axios.get(`${API_URL}/AllocationNumbers/${id}`);
    return response.data;
  }

  async create(data: Partial<IAllocationNumber>): Promise<IAllocationNumber> {
    const response = await axios.post(`${API_URL}/AllocationNumbers`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IAllocationNumber>): Promise<IAllocationNumber> {
    const response = await axios.put(`${API_URL}/AllocationNumbers/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/AllocationNumbers/${id}`);
  }
}

export const allocationNumberService = new AllocationNumberService();
