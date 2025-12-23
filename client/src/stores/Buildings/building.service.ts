import axios from 'axios';
import { IBuilding } from './building.interface';

const API_URL = '/api';

export class BuildingService {

  async getAll(committeeId?: string): Promise<IBuilding[]> {
    // Use custom endpoint for committee buildings to ensure we get all buildings
    try {
      const response = await axios.get(`${API_URL}/committee/buildings`);
      return response.data;
    } catch (error: any) {
      // Fallback to regular endpoint if custom endpoint fails
      const response = await axios.get(`${API_URL}/buildings`, {
        params: committeeId ? { committeeId } : {}
      });
      return response.data;
    }
  }

  async getById(id: string): Promise<IBuilding> {
    const response = await axios.get(`${API_URL}/buildings/${id}`);
    return response.data;
  }

  async create(data: Partial<IBuilding>): Promise<IBuilding> {
    const response = await axios.post(`${API_URL}/buildings`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IBuilding>): Promise<IBuilding> {
    const response = await axios.put(`${API_URL}/buildings/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/buildings/${id}`);
  }
}

export const buildingService = new BuildingService();

