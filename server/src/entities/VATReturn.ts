import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { isAdmin, getUserBusinessId, isBusinessMember } from '../utils/authorization';

export enum VATReturnStatus {
  Draft = 'draft',
  Submitted = 'submitted',
  Approved = 'approved',
  Rejected = 'rejected'
}

@Entity<VATReturn>('vat_returns', {
  allowApiRead: (vatReturn, c) => {
    if (isAdmin()) return true;
    if (!vatReturn) return true;
    return isBusinessMember(vatReturn.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userBusinessId = getUserBusinessId();
    if (isAdmin() || !userBusinessId) return {};
    return { businessId: userBusinessId } as EntityFilter<VATReturn>;
  }
})
export class VATReturn extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'business_id' })
  businessId = '';

  @Fields.string({ validate: Validators.required, dbName: 'period_type' })
  periodType: 'monthly' | 'bi_monthly' | 'quarterly' = 'monthly';

  @Fields.number({ allowNull: true, dbName: 'period_month' })
  periodMonth?: number;

  @Fields.number({ validate: Validators.required, dbName: 'period_year' })
  periodYear = new Date().getFullYear();

  @Fields.number({ allowNull: true, dbName: 'period_quarter' })
  periodQuarter?: number;

  @Fields.dateOnly({ validate: Validators.required, dbName: 'start_date' })
  startDate = new Date();

  @Fields.dateOnly({ validate: Validators.required, dbName: 'end_date' })
  endDate = new Date();

  @Fields.number({ dbName: 'total_sales' })
  totalSales = 0;

  @Fields.number({ dbName: 'total_vat_collected' })
  totalVatCollected = 0;

  @Fields.number({ dbName: 'total_purchases' })
  totalPurchases = 0;

  @Fields.number({ dbName: 'total_vat_paid' })
  totalVatPaid = 0;

  @Fields.number({ dbName: 'vat_owed' })
  vatOwed = 0;

  @Fields.string()
  status: VATReturnStatus = VATReturnStatus.Draft;

  @Fields.dateOnly({ allowNull: true, dbName: 'submitted_date' })
  submittedDate?: Date;

  @Fields.string({ allowNull: true, dbName: 'tax_authority_reference' })
  taxAuthorityReference?: string;

  @Fields.string({ allowNull: true })
  notes?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<VATReturn, Business>(() => Business, 'businessId')
  business?: Business;
}


