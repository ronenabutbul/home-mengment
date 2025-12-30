import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { isAdmin, getUserBusinessId, isBusinessMember } from '../utils/authorization';

@Entity<Customer>('customers', {
  allowApiRead: (customer, c) => {
    if (isAdmin()) return true;
    if (!customer) return true;
    return isBusinessMember(customer.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userBusinessId = getUserBusinessId();
    if (isAdmin() || !userBusinessId) return {};
    return { businessId: userBusinessId } as EntityFilter<Customer>;
  }
})
export class Customer extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'business_id' })
  businessId = '';

  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.string({ allowNull: true })
  email?: string;

  @Fields.string({ allowNull: true })
  phone?: string;

  @Fields.string({ allowNull: true, dbName: 'id_number' })
  idNumber?: string;

  @Fields.string({ allowNull: true, dbName: 'tax_id' })
  taxId?: string;

  @Fields.string({ allowNull: true })
  address?: string;

  @Fields.string({ allowNull: true })
  city?: string;

  @Fields.string({ allowNull: true, dbName: 'postal_code' })
  postalCode?: string;

  @Fields.string({ allowNull: true, dbName: 'preferred_language' })
  preferredLanguage?: string;

  @Fields.boolean({ dbName: 'is_active', defaultValue: true })
  isActive = true;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Customer, Business>(() => Business, 'businessId')
  business?: Business;
}


