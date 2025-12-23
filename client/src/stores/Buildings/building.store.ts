import { makeAutoObservable, runInAction } from 'mobx';
import { BuildingModel } from './building.model';
import { buildingService } from './building.service';
import { IBuilding } from './building.interface';

export class BuildingStore {
  buildings: BuildingModel[] = [];
  currentBuilding: BuildingModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadBuildings(committeeId?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const buildings = await buildingService.getAll(committeeId);
      runInAction(() => {
        this.buildings = buildings.map(b => new BuildingModel(b));
        this.isLoading = false;
      });
    } catch (error: any) {
      console.error('Failed to load buildings:', error);
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load buildings';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadBuilding(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const building = await buildingService.getById(id);
      runInAction(() => {
        this.currentBuilding = new BuildingModel(building);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load building';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createBuilding(data: Partial<IBuilding>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const building = await buildingService.create(data);
      runInAction(() => {
        this.buildings.push(new BuildingModel(building));
        this.isLoading = false;
      });
      return building;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to create building';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateBuilding(id: string, data: Partial<IBuilding>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const building = await buildingService.update(id, data);
      runInAction(() => {
        const index = this.buildings.findIndex(b => b.id === id);
        if (index !== -1) {
          this.buildings[index] = new BuildingModel(building);
        }
        if (this.currentBuilding?.id === id) {
          this.currentBuilding = new BuildingModel(building);
        }
        this.isLoading = false;
      });
      return building;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to update building';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteBuilding(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await buildingService.delete(id);
      runInAction(() => {
        this.buildings = this.buildings.filter(b => b.id !== id);
        if (this.currentBuilding?.id === id) {
          this.currentBuilding = null;
        }
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to delete building';
        this.isLoading = false;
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

export const buildingStore = new BuildingStore();

