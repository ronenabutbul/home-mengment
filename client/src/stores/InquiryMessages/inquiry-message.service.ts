import axios from 'axios';
import { IInquiryMessage } from './inquiry-message.interface';

const API_URL = '/api';

export class InquiryMessageService {
  // Get messages for an inquiry
  async getMessages(inquiryId: string): Promise<IInquiryMessage[]> {
    const response = await axios.get(`${API_URL}/committee/owner-inquiries/${inquiryId}/messages`);
    return response.data;
  }

  // Send message to inquiry
  async sendMessage(inquiryId: string, content: string): Promise<IInquiryMessage> {
    const response = await axios.post(`${API_URL}/committee/owner-inquiries/${inquiryId}/messages`, {
      content
    });
    return response.data;
  }

  // Mark message as read
  async markAsRead(inquiryId: string, messageId: string): Promise<void> {
    await axios.put(`${API_URL}/committee/owner-inquiries/${inquiryId}/messages/${messageId}/read`);
  }

  // Get unread count for owner
  async getOwnerUnreadCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner/inquiries/unread-count`);
    return response.data.count || 0;
  }

  // Get unread count for committee
  async getCommitteeUnreadCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner-inquiries/unread-count`);
    return response.data.count || 0;
  }

  // Get new inquiries count for committee
  async getNewInquiriesCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner-inquiries/new-count`);
    return response.data.count || 0;
  }

  // Get status changes count for owner
  async getStatusChangesCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner/inquiries/status-changes/unread-count`);
    return response.data.count || 0;
  }
}

export const inquiryMessageService = new InquiryMessageService();

