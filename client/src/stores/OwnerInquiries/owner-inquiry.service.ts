import axios from 'axios';
import { IOwnerInquiry } from './owner-inquiry.interface';

const API_URL = '/api';

export class OwnerInquiryService {
  // Get owner's inquiries (for owners)
  async getOwnerInquiries(): Promise<IOwnerInquiry[]> {
    const response = await axios.get(`${API_URL}/committee/owner/inquiries`);
    return response.data;
  }

  // Create new inquiry (for owners)
  async createInquiry(data: {
    apartmentId?: string; // Optional now, backend will use first apartment
    subject: string;
    customSubject?: string;
    content: string;
  }): Promise<IOwnerInquiry> {
    const response = await axios.post(`${API_URL}/committee/owner/inquiries`, data);
    return response.data;
  }

  // Get all inquiries (for committee)
  async getAllInquiries(): Promise<IOwnerInquiry[]> {
    const response = await axios.get(`${API_URL}/committee/owner-inquiries`);
    return response.data;
  }

  // Get single inquiry (for committee)
  async getInquiryById(id: string): Promise<IOwnerInquiry> {
    const response = await axios.get(`${API_URL}/committee/owner-inquiries/${id}`);
    return response.data;
  }

  // Update inquiry (status and response) (for committee)
  async updateInquiry(id: string, data: { status?: string; response?: string }): Promise<IOwnerInquiry> {
    const response = await axios.put(`${API_URL}/committee/owner-inquiries/${id}`, data);
    return response.data;
  }

  // Mark inquiry as viewed (update last_viewed_by_owner or last_viewed_by_committee)
  async markAsViewed(id: string): Promise<void> {
    await axios.put(`${API_URL}/committee/owner-inquiries/${id}/mark-viewed`);
  }
}

export const ownerInquiryService = new OwnerInquiryService();

