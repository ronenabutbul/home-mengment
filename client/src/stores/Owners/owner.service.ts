import axios from 'axios';
import { IOwner, IOwnerMonthlyPaymentsResponse } from './owner.interface';

const API_URL = '/api';

export class OwnerService {
  async getAll(): Promise<IOwner[]> {
    // Use custom endpoint to get owners filtered by committee
    const response = await axios.get(`${API_URL}/committee/owners`);
    return response.data;
  }

  async getById(id: string): Promise<IOwner> {
    const response = await axios.get(`${API_URL}/owners/${id}`);
    return response.data;
  }

  async create(data: Partial<IOwner>): Promise<IOwner> {
    const response = await axios.post(`${API_URL}/owners`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IOwner>): Promise<IOwner> {
    const response = await axios.put(`${API_URL}/owners/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/owners/${id}`);
  }

  async getOwnerMonthlyPayments(): Promise<IOwnerMonthlyPaymentsResponse> {
    const response = await axios.get(`${API_URL}/committee/owner/monthly-payments`);
    return response.data;
  }

  async getOwnerApartments(): Promise<{ ownerName: string; apartments: Array<{ id: string; apartmentNumber: string; buildingId: string; buildingName: string }>; totalBuildings: number }> {
    const response = await axios.get(`${API_URL}/committee/owner/apartments`);
    return response.data;
  }
}

export const ownerService = new OwnerService();

