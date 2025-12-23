import { IApartment } from './apartment.interface';
import { BuildingModel } from '../Buildings/building.model';
import { OwnerModel } from '../Owners/owner.model';

export class ApartmentModel implements IApartment {
  id: string;
  buildingId: string;
  ownerId?: string; // Property owner
  tenantId?: string; // Tenant/Resident
  number: string;
  floor?: number;
  monthlyFee: number;
  createdAt: Date;
  updatedAt: Date;
  building?: BuildingModel;
  owner?: OwnerModel; // Property owner
  tenant?: OwnerModel; // Tenant/Resident

  constructor(data: IApartment) {
    this.id = data.id;
    this.buildingId = data.buildingId;
    this.ownerId = data.ownerId;
    this.tenantId = data.tenantId;
    this.number = data.number;
    this.floor = data.floor;
    this.monthlyFee = data.monthlyFee;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
    // Convert building and owner objects to models if they exist
    if (data.building) {
      this.building = new BuildingModel(data.building as any);
    }
    if (data.owner) {
      this.owner = new OwnerModel(data.owner as any);
    }
    if (data.tenant) {
      this.tenant = new OwnerModel(data.tenant as any);
    }
  }
}

