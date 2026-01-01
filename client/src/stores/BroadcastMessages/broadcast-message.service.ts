import axios from 'axios';
import { IBroadcastMessage } from './broadcast-message.interface';

const API_URL = '/api';

export class BroadcastMessageService {
  async getAll(): Promise<IBroadcastMessage[]> {
    const response = await axios.get(`${API_URL}/committee/broadcast-messages`);
    return response.data;
  }

  async getById(id: string): Promise<IBroadcastMessage> {
    const response = await axios.get(`${API_URL}/committee/broadcast-messages/${id}`);
    return response.data;
  }

  async create(data: { title: string; content: string; isUrgent?: boolean }): Promise<IBroadcastMessage> {
    const response = await axios.post(`${API_URL}/committee/broadcast-messages`, data);
    return response.data;
  }

  async getViewers(id: string): Promise<any[]> {
    const response = await axios.get(`${API_URL}/committee/broadcast-messages/${id}/viewers`);
    return response.data;
  }

  // Owner methods
  async getOwnerMessages(): Promise<IBroadcastMessage[]> {
    const response = await axios.get(`${API_URL}/committee/owner/broadcast-messages`);
    return response.data;
  }

  async markAsRead(id: string): Promise<void> {
    await axios.put(`${API_URL}/committee/owner/broadcast-messages/${id}/mark-read`);
  }

  async getUnreadCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner/broadcast-messages/unread-count`);
    return response.data.count || 0;
  }
}

export const broadcastMessageService = new BroadcastMessageService();







