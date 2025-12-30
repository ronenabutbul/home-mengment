import { makeAutoObservable } from 'mobx';
import { documentSeriesService } from './document-series.service';
import { IDocumentSeries } from './document-series.interface';

export class DocumentSeriesStore {
  series: IDocumentSeries[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadDocumentSeries() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await documentSeriesService.getAll();
      this.series = data.map(s => ({
        ...s,
        createdAt: new Date(s.createdAt),
        updatedAt: new Date(s.updatedAt)
      }));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async loadSeries() {
    return this.loadDocumentSeries();
  }

  async createDocumentSeries(data: Partial<IDocumentSeries>) {
    this.isLoading = true;
    this.error = null;
    try {
      const series = await documentSeriesService.create(data);
      this.series.push({
        ...series,
        createdAt: new Date(series.createdAt),
        updatedAt: new Date(series.updatedAt)
      });
      return series;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async createSeries(data: Partial<IDocumentSeries>) {
    return this.createDocumentSeries(data);
  }

  async updateDocumentSeries(id: string, data: Partial<IDocumentSeries>) {
    this.isLoading = true;
    this.error = null;
    try {
      const series = await documentSeriesService.update(id, data);
      const index = this.series.findIndex(s => s.id === id);
      if (index !== -1) {
        this.series[index] = {
          ...series,
          createdAt: new Date(series.createdAt),
          updatedAt: new Date(series.updatedAt)
        };
      }
      return series;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteDocumentSeries(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await documentSeriesService.delete(id);
      this.series = this.series.filter(s => s.id !== id);
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
    this.isLoading = true;
    this.error = null;
    try {
      const series = await documentSeriesService.create(data);
      this.series.push({
        ...series,
        createdAt: new Date(series.createdAt),
        updatedAt: new Date(series.updatedAt)
      });
      return series;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async verifySeries(committeeId: string, documentType: string, seriesName?: string) {
    this.isLoading = true;
    this.error = null;
    try {
      const result = await documentSeriesService.verify(committeeId, documentType, seriesName);
      return result;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const documentSeriesStore = new DocumentSeriesStore();


