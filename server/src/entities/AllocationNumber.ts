import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { Invoice } from './Invoice';
import { isAdmin, getUserBusinessId, isBusinessMember, isAuthenticated } from '../utils/authorization';

export enum AllocationStatus {
  Active = 'active',
  Used = 'used',
  Expired = 'expired',
  Cancelled = 'cancelled'
}

@Entity<AllocationNumber>('allocation_numbers', {
  allowApiRead: (allocation, c) => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) return false; // User must have a current business
    if (!allocation) return true; // For getAll requests, apiPrefilter will handle filtering
    return isBusinessMember(allocation.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    if (isAdmin()) return {};
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      // Return filter that matches nothing if user has no business
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<AllocationNumber>;
    }
    return { businessId: userBusinessId } as EntityFilter<AllocationNumber>;
  }
})
export class AllocationNumber extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'business_id' })
  businessId = '';

  @Fields.uuid({ allowNull: true, dbName: 'invoice_id' })
  invoiceId?: string;

  @Fields.string({ validate: Validators.required, dbName: 'allocation_number' })
  allocationNumber = '';

  @Fields.dateOnly({ validate: Validators.required, dbName: 'issue_date' })
  issueDate = new Date();

  @Fields.dateOnly({ allowNull: true, dbName: 'expiry_date' })
  expiryDate?: Date;

  @Fields.string()
  status: AllocationStatus = AllocationStatus.Active;

  @Fields.string({ allowNull: true })
  notes?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<AllocationNumber, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toOne<AllocationNumber, Invoice>(() => Invoice, 'invoiceId')
  invoice?: Invoice;
}


