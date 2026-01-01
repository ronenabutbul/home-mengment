import { makeAutoObservable, runInAction } from 'mobx';
import { BusinessModel } from './business.model';
import { businessService } from './business.service';
import { IBusiness } from './business.interface';
import { userStore } from '../Users/user.store';

export class BusinessStore {
  businesses: BusinessModel[] = [];
  currentBusiness: BusinessModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadBusinesses() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const data = await businessService.getAll();
      runInAction(() => {
        this.businesses = data.map(item => new BusinessModel(item));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load businesses';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadCurrentBusiness() {
    const businessId = userStore.currentUser?.currentBusinessId;
    if (!businessId) {
      runInAction(() => {
        this.currentBusiness = null;
      });
      return;
    }

    try {
      const data = await businessService.getById(businessId);
      runInAction(() => {
        this.currentBusiness = new BusinessModel(data);
      });
    } catch (error: any) {
      console.error('Failed to load current business:', error);
      runInAction(() => {
        this.currentBusiness = null;
      });
    }
  }

  async loadBusiness(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const data = await businessService.getById(id);
      runInAction(() => {
        const business = new BusinessModel(data);
        const index = this.businesses.findIndex(b => b.id === id);
        if (index >= 0) {
          this.businesses[index] = business;
        } else {
          this.businesses.push(business);
        }
        this.isLoading = false;
      });
      return this.businesses.find(b => b.id === id) || null;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load business';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createBusiness(data: Partial<IBusiness>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const created = await businessService.create(data);
      runInAction(() => {
        this.businesses.push(new BusinessModel(created));
        this.isLoading = false;
      });
      return new BusinessModel(created);
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to create business';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateBusiness(id: string, data: Partial<IBusiness>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const updated = await businessService.update(id, data);
      runInAction(() => {
        const index = this.businesses.findIndex(b => b.id === id);
        if (index >= 0) {
          this.businesses[index] = new BusinessModel(updated);
        }
        if (this.currentBusiness?.id === id) {
          this.currentBusiness = new BusinessModel(updated);
        }
        this.isLoading = false;
      });
      return new BusinessModel(updated);
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to update business';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async setCurrentBusiness(businessId: string | null) {
    try {
      await businessService.setCurrent(businessId);
      await userStore.fetchCurrentUser(); // Refresh user to get updated currentBusinessId
      if (businessId) {
        await this.loadCurrentBusiness();
      } else {
        runInAction(() => {
          this.currentBusiness = null;
        });
      }
    } catch (error: any) {
      console.error('Failed to set current business:', error);
      throw error;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const businessStore = new BusinessStore();



