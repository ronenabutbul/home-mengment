import { IBuilding } from './building.interface';

export class BuildingModel implements IBuilding {
  id: string;
  committeeId: string;
  name: string;
  address: string;
  floors?: number;
  apartmentsCount?: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IBuilding) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.name = data.name;
    this.address = data.address;
    this.floors = data.floors;
    this.apartmentsCount = data.apartmentsCount;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}











