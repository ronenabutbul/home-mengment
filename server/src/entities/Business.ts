import { Entity, Fields, Relations, IdEntity, Allow, EntityFilter } from 'remult';
import { User } from './User';
import { BusinessType } from './BusinessType';
import { VATReportingPeriod } from './Committee';
import { Receipt } from './Receipt';
import { Invoice } from './Invoice';
import { Customer } from './Customer';
import { isBusinessOwner, isBusinessMember, isAdmin, getUserBusinessId, belongsToBusiness, isAuthenticated } from '../utils/authorization';

@Entity<Business>('businesses', {
  allowApiRead: (business, c) => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    if (!business) return true; // For getAll requests, apiPrefilter will handle filtering
    return belongsToBusiness(business.id);
  },
  allowApiInsert: () => true, // Will be handled by service
  allowApiUpdate: (business, c) => {
    if (isAdmin()) return true;
    if (!business) return false;
    return isBusinessOwner(business.id);
  },
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userBusinessId = getUserBusinessId();
    if (isAdmin() || !userBusinessId) {
      return {};
    }
    return { id: userBusinessId } as EntityFilter<Business>;
  }
})
export class Business extends IdEntity {
  @Fields.uuid({ validate: (b) => !!b.adminId, dbName: 'admin_id' })
  adminId = '';

  @Fields.string()
  type: BusinessType = BusinessType.AuthorizedDealer;

  @Fields.string({ validate: (b) => !!b.name })
  name = '';

  @Fields.string({ allowNull: true, dbName: 'tax_id' })
  taxId?: string;

  @Fields.string({ allowNull: true, dbName: 'business_identifier' })
  businessIdentifier?: string;

  @Fields.string({ allowNull: true, dbName: 'business_address' })
  businessAddress?: string;

  @Fields.number({ allowNull: true, dbName: 'vat_rate' })
  vatRate?: number;

  @Fields.string({ allowNull: true, dbName: 'vat_reporting_period' })
  vatReportingPeriod?: VATReportingPeriod;

  @Fields.string({ allowNull: true })
  contactName?: string;

  @Fields.string({ allowNull: true })
  contactPhone?: string;

  @Fields.string({ allowNull: true })
  contactEmail?: string;

  @Fields.string({ allowNull: true })
  bankName?: string;

  @Fields.string({ allowNull: true, dbName: 'bank_account_number' })
  bankAccountNumber?: string;

  @Fields.string({ allowNull: true })
  bankBranch?: string;

  @Fields.boolean({ dbName: 'is_active', defaultValue: true })
  isActive = true;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Business, User>(() => User, 'adminId')
  admin?: User;

  @Relations.toMany<Business, Receipt>(() => Receipt, 'businessId')
  receipts?: Receipt[];

  @Relations.toMany<Business, Invoice>(() => Invoice, 'businessId')
  invoices?: Invoice[];

  @Relations.toMany<Business, Customer>(() => Customer, 'businessId')
  customers?: Customer[];
}

