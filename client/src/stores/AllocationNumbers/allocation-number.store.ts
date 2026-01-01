import { makeAutoObservable, runInAction } from 'mobx';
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
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const data = await allocationNumberService.getAll();
      runInAction(() => {
        this.allocationNumbers = data.map(a => new AllocationNumberModel(a));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
    }
  }

  async createAllocationNumber(data: Partial<IAllocationNumber>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const allocationNumber = await allocationNumberService.create(data);
      runInAction(() => {
        this.allocationNumbers.push(new AllocationNumberModel(allocationNumber));
        this.isLoading = false;
      });
      return allocationNumber;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateAllocationNumber(id: string, data: Partial<IAllocationNumber>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const allocationNumber = await allocationNumberService.update(id, data);
      runInAction(() => {
        const index = this.allocationNumbers.findIndex(a => a.id === id);
        if (index !== -1) {
          this.allocationNumbers[index] = new AllocationNumberModel(allocationNumber);
        }
        this.isLoading = false;
      });
      return allocationNumber;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteAllocationNumber(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await allocationNumberService.delete(id);
      runInAction(() => {
        this.allocationNumbers = this.allocationNumbers.filter(a => a.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }
}

export const allocationNumberStore = new AllocationNumberStore();
