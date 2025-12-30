import axios from 'axios';
import { IDocumentSeries } from './document-series.interface';

const API_URL = '/api';

export class DocumentSeriesService {
  async getAll(): Promise<IDocumentSeries[]> {
    const response = await axios.get(`${API_URL}/document-series`);
    return response.data;
  }

  async create(data: Partial<IDocumentSeries>): Promise<IDocumentSeries> {
    const response = await axios.post(`${API_URL}/document-series`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IDocumentSeries>): Promise<IDocumentSeries> {
    const response = await axios.put(`${API_URL}/DocumentSeries/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/DocumentSeries/${id}`);
  }

  async verify(committeeId: string, documentType: string, seriesName?: string): Promise<{
    valid: boolean;
    issues: string[];
    gaps: number[];
  }> {
    const response = await axios.post(`${API_URL}/document-series/verify`, {
      committeeId,
      documentType,
      seriesName
    });
    return response.data;
  }
}

export const documentSeriesService = new DocumentSeriesService();


