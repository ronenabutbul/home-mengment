import { makeAutoObservable, runInAction } from 'mobx';
import { OwnerModel } from './owner.model';
import { ownerService } from './owner.service';
import { IOwner, IMonthlyPayment, IOwnerMonthlyPaymentsResponse } from './owner.interface';

export class OwnerStore {
  owners: OwnerModel[] = [];
  monthlyPayments: IMonthlyPayment[] = [];
  monthlyPaymentsData: IOwnerMonthlyPaymentsResponse | null = null;
  ownerApartments: Array<{ id: string; apartmentNumber: string; buildingId: string; buildingName: string }> = [];
  ownerName: string = '';
  totalBuildings: number = 0;
  isLoading = false;
  isLoadingMonthlyPayments = false;
  isLoadingOwnerInfo = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadOwners() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const data = await ownerService.getAll();
      runInAction(() => {
        this.owners = data.map(item => new OwnerModel(item));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load owners';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createOwner(data: Partial<IOwner>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const newOwner = await ownerService.create(data);
      runInAction(() => {
        this.owners.push(new OwnerModel(newOwner));
        this.isLoading = false;
      });
      return newOwner;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to create owner';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateOwner(id: string, data: Partial<IOwner>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const updated = await ownerService.update(id, data);
      runInAction(() => {
        const index = this.owners.findIndex(owner => owner.id === id);
        if (index !== -1) {
          this.owners[index] = new OwnerModel(updated);
        }
        this.isLoading = false;
      });
      return updated;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to update owner';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteOwner(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await ownerService.delete(id);
      runInAction(() => {
        this.owners = this.owners.filter(owner => owner.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to delete owner';
        this.isLoading = false;
      });
      throw error;
    }
  }

  getOwnerById(id: string): OwnerModel | undefined {
    return this.owners.find(owner => owner.id === id);
  }

  async loadMonthlyPayments() {
    runInAction(() => {
      this.isLoadingMonthlyPayments = true;
      this.error = null;
    });

    try {
      const data = await ownerService.getOwnerMonthlyPayments();
      runInAction(() => {
        this.monthlyPayments = data.monthlyPayments;
        this.monthlyPaymentsData = data;
        this.isLoadingMonthlyPayments = false;
      });
      return data;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load monthly payments';
        this.isLoadingMonthlyPayments = false;
      });
      throw error;
    }
  }

  async loadOwnerInfo() {
    runInAction(() => {
      this.isLoadingOwnerInfo = true;
      this.error = null;
    });

    try {
      const data = await ownerService.getOwnerApartments();
      runInAction(() => {
        this.ownerName = data.ownerName;
        this.ownerApartments = data.apartments;
        this.totalBuildings = data.totalBuildings;
        this.isLoadingOwnerInfo = false;
      });
      return data;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load owner info';
        this.isLoadingOwnerInfo = false;
      });
      throw error;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const ownerStore = new OwnerStore();


