import axios from 'axios';
import { ISurvey, ISurveyStats, ISurveyResults } from './survey.interface';

const API_URL = '/api';

export class SurveyService {
  // Committee methods
  async getAll(): Promise<ISurvey[]> {
    const response = await axios.get(`${API_URL}/committee/surveys`);
    return response.data;
  }

  async getById(id: string): Promise<ISurvey> {
    const response = await axios.get(`${API_URL}/committee/surveys/${id}`);
    return response.data;
  }

  async create(data: {
    committeeId: string;
    title: string;
    description?: string;
    type: string;
    recipientType: string;
    deadline?: string;
    allowAnonymous?: boolean;
    questions: Array<{
      questionText: string;
      questionType: string;
      isRequired?: boolean;
      options?: Array<{ optionText: string }>;
    }>;
  }): Promise<ISurvey> {
    const response = await axios.post(`${API_URL}/committee/surveys`, data);
    return response.data;
  }

  async update(id: string, data: {
    title: string;
    description?: string;
    type: string;
    recipientType: string;
    deadline?: string;
    allowAnonymous?: boolean;
    questions: Array<{
      questionText: string;
      questionType: string;
      isRequired?: boolean;
      options?: Array<{ optionText: string }>;
    }>;
  }): Promise<void> {
    await axios.put(`${API_URL}/committee/surveys/${id}`, data);
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/committee/surveys/${id}`);
  }

  async publish(id: string): Promise<void> {
    await axios.post(`${API_URL}/committee/surveys/${id}/publish`);
  }

  async close(id: string): Promise<void> {
    await axios.post(`${API_URL}/committee/surveys/${id}/close`);
  }

  async getResponses(id: string): Promise<any[]> {
    const response = await axios.get(`${API_URL}/committee/surveys/${id}/responses`);
    return response.data;
  }

  async getResponsesTable(id: string): Promise<{ questions: any[]; data: any[] }> {
    const response = await axios.get(`${API_URL}/committee/surveys/${id}/responses-table`);
    return response.data;
  }

  async getStats(id: string): Promise<ISurveyStats> {
    const response = await axios.get(`${API_URL}/committee/surveys/${id}/stats`);
    return response.data;
  }

  // Owner methods
  async getOwnerSurveys(): Promise<ISurvey[]> {
    const response = await axios.get(`${API_URL}/owner/surveys`);
    return response.data;
  }

  async getOwnerSurvey(id: string): Promise<ISurvey> {
    const response = await axios.get(`${API_URL}/owner/surveys/${id}`);
    console.log('[survey.service] getOwnerSurvey response:', response.data);
    console.log('[survey.service] hasResponded:', response.data.hasResponded);
    console.log('[survey.service] existingResponses:', response.data.existingResponses);
    return response.data;
  }

  async submitResponse(id: string, responses: Array<{ questionId: string; responseData: any }>): Promise<void> {
    await axios.post(`${API_URL}/owner/surveys/${id}/responses`, { responses });
  }

  async markAsViewed(id: string): Promise<void> {
    await axios.put(`${API_URL}/owner/surveys/${id}/view`);
  }

  async getResults(id: string): Promise<ISurveyResults> {
    const response = await axios.get(`${API_URL}/owner/surveys/${id}/results`);
    return response.data;
  }

  async getUnreadCount(): Promise<number> {
    try {
      const response = await axios.get(`${API_URL}/owner/surveys/unread-count`);
      return response.data.count || 0;
    } catch (error: any) {
      console.error('Error getting survey unread count:', error);
      throw error;
    }
  }
}

export const surveyService = new SurveyService();

