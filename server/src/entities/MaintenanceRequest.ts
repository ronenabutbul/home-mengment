import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Apartment } from './Apartment';
import { Owner } from './Owner';
import { Contractor } from './Contractor';

export enum MaintenanceStatus {
  Open = 'open',
  InProgress = 'in_progress',
  Completed = 'completed',
  Cancelled = 'cancelled'
}

export enum MaintenancePriority {
  Low = 'low',
  Normal = 'normal',
  High = 'high',
  Urgent = 'urgent'
}

@Entity<MaintenanceRequest>('maintenance_requests')
export class MaintenanceRequest extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.uuid({ validate: Validators.required })
  ownerId = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string()
  status: MaintenanceStatus = MaintenanceStatus.Open;

  @Fields.string()
  priority: MaintenancePriority = MaintenancePriority.Normal;

  @Fields.uuid({ allowNull: true })
  assignedContractorId?: string;

  @Fields.date()
  date = new Date();

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<MaintenanceRequest, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;

  @Relations.toOne<MaintenanceRequest, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<MaintenanceRequest, Contractor>(() => Contractor, 'assignedContractorId')
  assignedContractor?: Contractor;
}











