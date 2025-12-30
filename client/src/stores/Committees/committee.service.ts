import axios from 'axios';
import { ICommittee } from './committee.interface';

const API_URL = '/api';

export class CommitteeService {
  async getAll(): Promise<ICommittee[]> {
    const response = await axios.get(`${API_URL}/user/committees`);
    return response.data;
  }

  async getById(id: string): Promise<ICommittee> {
    const response = await axios.get(`${API_URL}/committees/${id}`);
    return response.data;
  }

  async getCurrent(): Promise<ICommittee> {
    const response = await axios.get(`${API_URL}/committee/current`);
    return response.data;
  }

  async create(data: Partial<ICommittee>): Promise<ICommittee> {
    const response = await axios.post(`${API_URL}/committees`, data);
    return response.data;
  }

  async update(id: string, data: Partial<ICommittee>): Promise<ICommittee> {
    // Use custom endpoint /api/committee/:id instead of /api/committees/:id
    const response = await axios.put(`${API_URL}/committee/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/committees/${id}`);
  }
}

export const committeeService = new CommitteeService();

