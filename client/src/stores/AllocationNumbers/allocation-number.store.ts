import { makeAutoObservable } from 'mobx';
import { allocationNumberService } from './allocation-number.service';
import { AllocationNumberModel, IAllocationNumber } from './allocation-number.model';

export class AllocationNumberStore {
  allocationNumbers: AllocationNumberModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadAllocationNumbers() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await allocationNumberService.getAll();
      this.allocationNumbers = data.map(a => new AllocationNumberModel(a));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async createAllocationNumber(data: Partial<IAllocationNumber>) {
    this.isLoading = true;
    this.error = null;
    try {
      const allocationNumber = await allocationNumberService.create(data);
      this.allocationNumbers.push(new AllocationNumberModel(allocationNumber));
      return allocationNumber;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateAllocationNumber(id: string, data: Partial<IAllocationNumber>) {
    this.isLoading = true;
    this.error = null;
    try {
      const allocationNumber = await allocationNumberService.update(id, data);
      const index = this.allocationNumbers.findIndex(a => a.id === id);
      if (index !== -1) {
        this.allocationNumbers[index] = new AllocationNumberModel(allocationNumber);
      }
      return allocationNumber;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteAllocationNumber(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await allocationNumberService.delete(id);
      this.allocationNumbers = this.allocationNumbers.filter(a => a.id !== id);
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const allocationNumberStore = new AllocationNumberStore();
