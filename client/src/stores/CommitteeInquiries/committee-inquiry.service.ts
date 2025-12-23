import axios from 'axios';
import { ICommitteeInquiry } from './committee-inquiry.interface';

const API_URL = '/api';

export class CommitteeInquiryService {
  // Get all inquiries (committee)
  async getAll(): Promise<ICommitteeInquiry[]> {
    const response = await axios.get(`${API_URL}/committee/inquiries`);
    return response.data;
  }

  // Create inquiry (committee)
  async createInquiry(data: {
    ownerId: string;
    apartmentId?: string;
    subject: string;
    content: string;
  }): Promise<ICommitteeInquiry> {
    const response = await axios.post(`${API_URL}/committee/inquiries`, data);
    return response.data;
  }

  // Get owner's inquiries
  async getOwnerInquiries(): Promise<ICommitteeInquiry[]> {
    const response = await axios.get(`${API_URL}/committee/owner/committee-inquiries`);
    return response.data;
  }

  // Mark inquiry as viewed (owner)
  async markAsViewed(id: string): Promise<void> {
    await axios.put(`${API_URL}/committee/owner/committee-inquiries/${id}/mark-viewed`);
  }

  // Get unread count (owner)
  async getUnreadCount(): Promise<number> {
    const response = await axios.get(`${API_URL}/committee/owner/committee-inquiries/unread-count`);
    return response.data.count || 0;
  }
}

export const committeeInquiryService = new CommitteeInquiryService();

