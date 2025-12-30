import { makeAutoObservable } from 'mobx';
import { vatService } from './vat.service';
import { IVATReturn } from './vat.interface';

export class VATStore {
  vatReturns: IVATReturn[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadVATReturns() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await vatService.getAll();
      this.vatReturns = data.map(v => ({
        ...v,
        startDate: new Date(v.startDate),
        endDate: new Date(v.endDate),
        submittedDate: v.submittedDate ? new Date(v.submittedDate) : undefined,
        createdAt: new Date(v.createdAt),
        updatedAt: new Date(v.updatedAt)
      }));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async generateReturn(businessId: string, period: {
    type: 'monthly' | 'bi_monthly' | 'quarterly';
    month?: number;
    year: number;
    quarter?: number;
  }) {
    this.isLoading = true;
    this.error = null;
    try {
      const vatReturn = await vatService.generateReturn(businessId, period);
      const existingIndex = this.vatReturns.findIndex(v => v.id === vatReturn.id);
      const updatedReturn = {
        ...vatReturn,
        startDate: new Date(vatReturn.startDate),
        endDate: new Date(vatReturn.endDate),
        submittedDate: vatReturn.submittedDate ? new Date(vatReturn.submittedDate) : undefined,
        createdAt: new Date(vatReturn.createdAt),
        updatedAt: new Date(vatReturn.updatedAt)
      };
      if (existingIndex !== -1) {
        this.vatReturns[existingIndex] = updatedReturn;
      } else {
        this.vatReturns.push(updatedReturn);
      }
      return vatReturn;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateReturn(id: string, data: Partial<IVATReturn>) {
    this.isLoading = true;
    this.error = null;
    try {
      const vatReturn = await vatService.update(id, data);
      const index = this.vatReturns.findIndex(v => v.id === id);
      if (index !== -1) {
        this.vatReturns[index] = {
          ...vatReturn,
          startDate: new Date(vatReturn.startDate),
          endDate: new Date(vatReturn.endDate),
          submittedDate: vatReturn.submittedDate ? new Date(vatReturn.submittedDate) : undefined,
          createdAt: new Date(vatReturn.createdAt),
          updatedAt: new Date(vatReturn.updatedAt)
        };
      }
      return vatReturn;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const vatStore = new VATStore();


