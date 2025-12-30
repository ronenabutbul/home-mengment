import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Apartment } from './Apartment';
import { Payment } from './Payment';
import { ReceiptItem } from './ReceiptItem';
import { Business } from './Business';
import { isTreasurer, isCommitteeMember, isOwner, isAdmin, getUserCommitteeId, getUserBusinessId, isBusinessMember } from '../utils/authorization';
import { pool } from '../remult.config';

@Entity<Receipt>('receipts', {
  allowApiRead: (receipt, c) => {
    if (isAdmin()) return true;
    if (!receipt) return true;
    
    // Check if receipt belongs to business
    if (receipt.businessId) {
      return isBusinessMember(receipt.businessId);
    }
    
    // Check if receipt belongs to committee
    if (receipt.committeeId) {
      if (isTreasurer() || isCommitteeMember()) return true;
      // Owners can read receipts for apartments where they are the tenant (resident)
      if (isOwner() && (receipt?.apartment?.tenantId === c.user?.ownerId || receipt?.apartment?.ownerId === c.user?.ownerId)) return true;
    }
    
    return false;
  },
  allowApiInsert: () => isTreasurer() || isAdmin() || isCommitteeMember() || isBusinessMember(''),
  allowApiUpdate: () => isTreasurer() || isAdmin(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    if (isAdmin()) {
      return {};
    }
    
    const userBusinessId = getUserBusinessId();
    const userCommitteeId = getUserCommitteeId();
    
    // If user has business, filter by business_id
    if (userBusinessId) {
      return { businessId: userBusinessId } as EntityFilter<Receipt>;
    }
    
    // If user has committee, filter by committee_id through apartments
    if (userCommitteeId) {
      // Get all buildings for this committee
      const buildingResult = await pool.query(
        'SELECT id FROM buildings WHERE committee_id = $1',
        [userCommitteeId]
      );
      const buildingIds = buildingResult.rows.map((row: any) => row.id);
      
      if (buildingIds.length === 0) {
        return { apartmentId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Receipt>;
      }
      
      // Get all apartments for these buildings
      const apartmentResult = await pool.query(
        'SELECT id FROM apartments WHERE building_id = ANY($1::uuid[])',
        [buildingIds]
      );
      const apartmentIds = apartmentResult.rows.map((row: any) => row.id);
      
      if (apartmentIds.length === 0) {
        return { apartmentId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Receipt>;
      }
      
      if (apartmentIds.length === 1) {
        return { apartmentId: apartmentIds[0] } as EntityFilter<Receipt>;
      }
      
      return {};
    }
    
    return {};
  }
})
export class Receipt extends IdEntity {
  @Fields.number({ validate: Validators.required })
  number = 0;

  @Fields.uuid({ allowNull: true })
  apartmentId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'customer_id' })
  customerId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'business_id' })
  businessId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'committee_id' })
  committeeId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'series_id' })
  seriesId?: string;

  @Fields.string({ allowNull: true, dbName: 'document_type' })
  documentType?: string;

  @Fields.number({ validate: Validators.required, validate: (r) => r.amount > 0 })
  amount = 0;

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.number({ allowNull: true })
  periodMonth?: number;

  @Fields.number({ allowNull: true })
  periodYear?: number;

  @Fields.object({ allowNull: true })
  taxDetails?: any;

  @Fields.string({ allowNull: true })
  pdfPath?: string;

  // Payer details (can be from owner or manually entered)
  @Fields.string({ allowNull: true })
  payerName?: string;

  @Fields.string({ allowNull: true })
  payerIdNumber?: string;

  @Fields.string({ allowNull: true })
  payerAddress?: string;

  @Fields.string({ allowNull: true })
  payerPhone?: string;

  @Fields.string({ allowNull: true })
  payerEmail?: string;

  @Fields.boolean({ allowNull: true })
  payerFromOwner?: boolean; // true if payer details are from owner, false if manually entered

  // Digital signature
  @Fields.string({ allowNull: true })
  digitalSignature?: string; // base64 encoded signature

  @Fields.string({ allowNull: true, dbName: 'signature_public_key' })
  signaturePublicKey?: string; // base64 encoded public key

  @Fields.string({ allowNull: true, dbName: 'signature_algorithm' })
  signatureAlgorithm?: string; // e.g., 'RSA-SHA256'

  @Fields.dateOnly({ allowNull: true, dbName: 'signature_timestamp' })
  signatureTimestamp?: Date;

  // Payment periods (array of {month, year})
  @Fields.object({ allowNull: true })
  paymentPeriods?: Array<{ month: number; year: number }>;

  // Payment details
  @Fields.string({ allowNull: true, dbName: 'payment_method' })
  paymentMethod?: string;

  @Fields.dateOnly({ allowNull: true, dbName: 'payment_date' })
  paymentDate?: Date;

  @Fields.string({ allowNull: true, dbName: 'payment_reference' })
  paymentReference?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Receipt, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;

  @Relations.toOne<Receipt, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toMany<Receipt, Payment>(() => Payment, 'receiptId')
  payments?: Payment[];

  @Relations.toMany<Receipt, ReceiptItem>(() => ReceiptItem, 'receiptId')
  items?: ReceiptItem[];
}

