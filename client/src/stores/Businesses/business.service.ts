import axios from 'axios';
import { IBusiness } from './business.interface';

const API_URL = '/api';

export class BusinessService {
  async getAll(): Promise<IBusiness[]> {
    const response = await axios.get(`${API_URL}/user/businesses`);
    return response.data;
  }

  async getById(id: string): Promise<IBusiness> {
    const response = await axios.get(`${API_URL}/business/${id}`);
    return response.data;
  }

  async create(data: Partial<IBusiness>): Promise<IBusiness> {
    const response = await axios.post(`${API_URL}/business`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IBusiness>): Promise<IBusiness> {
    const response = await axios.put(`${API_URL}/business/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/business/${id}`);
  }

  async setCurrent(businessId: string | null): Promise<void> {
    await axios.patch(`${API_URL}/user/current-business`, { businessId });
  }
}

export const businessService = new BusinessService();

