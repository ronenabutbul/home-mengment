import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { isAdmin, getUserBusinessId, isBusinessMember } from '../utils/authorization';

@Entity<ProductService>('products_services', {
  allowApiRead: (product, c) => {
    if (isAdmin()) return true;
    if (!product) return true;
    return isBusinessMember(product.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userBusinessId = getUserBusinessId();
    if (isAdmin() || !userBusinessId) return {};
    return { businessId: userBusinessId } as EntityFilter<ProductService>;
  }
})
export class ProductService extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'business_id' })
  businessId = '';

  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string()
  type: 'product' | 'service' = 'service';

  @Fields.string({ allowNull: true })
  sku?: string;

  @Fields.number({ validate: Validators.required, dbName: 'unit_price' })
  unitPrice = 0;

  @Fields.number({ dbName: 'vat_rate' })
  vatRate = 18.00;

  @Fields.string()
  unit = 'unit';

  @Fields.boolean({ dbName: 'is_active', defaultValue: true })
  isActive = true;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<ProductService, Business>(() => Business, 'businessId')
  business?: Business;
}

