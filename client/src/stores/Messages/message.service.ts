import axios from 'axios';
import { IMessage } from './message.interface';

const API_URL = '/api';

export class MessageService {

  async getAll(committeeId?: string): Promise<IMessage[]> {
    const response = await axios.get(`${API_URL}/Messages`, {
      params: committeeId ? { committeeId } : {}
    });
    return response.data;
  }

  async getById(id: string): Promise<IMessage> {
    const response = await axios.get(`${API_URL}/Messages/${id}`);
    return response.data;
  }

  async create(data: Partial<IMessage>): Promise<IMessage> {
    const response = await axios.post(`${API_URL}/Messages`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IMessage>): Promise<IMessage> {
    const response = await axios.put(`${API_URL}/Messages/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Messages/${id}`);
  }

  async markAsRead(id: string): Promise<void> {
    await axios.put(`${API_URL}/committee/messages/${id}/read`);
  }
}

export const messageService = new MessageService();

