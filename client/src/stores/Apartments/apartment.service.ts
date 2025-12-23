import axios from 'axios';
import { IApartment } from './apartment.interface';

const API_URL = '/api';

export class ApartmentService {
  async getAll(buildingId?: string): Promise<IApartment[]> {
    // Use custom endpoint for committee apartments to bypass apiPrefilter limitation
    // This ensures we get all apartments from all buildings in the committee
    try {
      const response = await axios.get(`${API_URL}/committee/apartments`);
      // If buildingId is specified, filter client-side
      if (buildingId) {
        return response.data.filter((apt: IApartment) => apt.buildingId === buildingId);
      }
      return response.data;
    } catch (error: any) {
      // Fallback to regular endpoint if custom endpoint fails
      const response = await axios.get(`${API_URL}/apartments`, {
        params: buildingId ? { buildingId } : {}
      });
      return response.data;
    }
  }

  async getById(id: string): Promise<IApartment> {
    const response = await axios.get(`${API_URL}/apartments/${id}`);
    return response.data;
  }

  async create(data: Partial<IApartment>): Promise<IApartment> {
    const response = await axios.post(`${API_URL}/apartments`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IApartment>): Promise<IApartment> {
    const response = await axios.put(`${API_URL}/apartments/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/apartments/${id}`);
  }
}

export const apartmentService = new ApartmentService();

