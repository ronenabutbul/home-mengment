import { IBuilding } from '../Buildings/building.interface';
import { IOwner } from '../Owners/owner.interface';

export interface IApartment {
  id: string;
  buildingId: string;
  ownerId?: string; // Property owner
  tenantId?: string; // Tenant/Resident (who lives in the apartment)
  number: string;
  floor?: number;
  monthlyFee: number;
  createdAt: Date;
  updatedAt: Date;
  building?: IBuilding;
  owner?: IOwner; // Property owner
  tenant?: IOwner; // Tenant/Resident
}

