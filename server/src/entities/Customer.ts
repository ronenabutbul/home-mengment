import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter, remult } from 'remult';
import { Business } from './Business';
import { isAdmin, getUserBusinessId, isBusinessMember, isAuthenticated } from '../utils/authorization';

@Entity<Customer>('customers', {
  allowApiRead: () => {
    // Let apiPrefilter handle all filtering - simpler and more reliable
    if (isAdmin()) return true;
    const userBusinessId = getUserBusinessId();
    return !!userBusinessId; // User must have a business
  },
  allowApiInsert: () => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    const userBusinessId = getUserBusinessId();
    return !!userBusinessId; // User must have a business
  },
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    if (isAdmin()) return {};
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      // Return filter that matches nothing if user has no business
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Customer>;
    }
    return { businessId: userBusinessId } as EntityFilter<Customer>;
  },
  saving: async (customer) => {
    // Ensure businessId is set from user context for security
    // Always use the user's currentBusinessId to prevent users from creating customers for other businesses
    if (!isAdmin()) {
      const userBusinessId = getUserBusinessId();
      if (userBusinessId) {
        // Always override businessId with user's currentBusinessId for security
        // This ensures users can only create customers for their own business
        customer.businessId = userBusinessId;
      } else {
        throw new Error('User must have a current business to create customers');
      }
    }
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


