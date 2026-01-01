import { makeAutoObservable, runInAction } from 'mobx';
import { ApartmentModel } from './apartment.model';
import { apartmentService } from './apartment.service';
import { IApartment } from './apartment.interface';

export class ApartmentStore {
  apartments: ApartmentModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadApartments(buildingId?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const data = await apartmentService.getAll(buildingId);
      runInAction(() => {
        this.apartments = data.map(item => new ApartmentModel(item));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load apartments';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createApartment(data: Partial<IApartment>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const newApartment = await apartmentService.create(data);
      runInAction(() => {
        this.apartments.push(new ApartmentModel(newApartment));
        this.isLoading = false;
      });
      return newApartment;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to create apartment';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateApartment(id: string, data: Partial<IApartment>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const updated = await apartmentService.update(id, data);
      runInAction(() => {
        const index = this.apartments.findIndex(apt => apt.id === id);
        if (index !== -1) {
          this.apartments[index] = new ApartmentModel(updated);
        }
        this.isLoading = false;
      });
      return updated;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to update apartment';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteApartment(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await apartmentService.delete(id);
      runInAction(() => {
        this.apartments = this.apartments.filter(apt => apt.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to delete apartment';
        this.isLoading = false;
      });
      throw error;
    }
  }

  getApartmentById(id: string): ApartmentModel | undefined {
    return this.apartments.find(apt => apt.id === id);
  }

  getApartmentsByBuilding(buildingId: string): ApartmentModel[] {
    return this.apartments.filter(apt => apt.buildingId === buildingId);
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const apartmentStore = new ApartmentStore();











