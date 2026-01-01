import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { Committee } from './Committee';
import { isAdmin, getUserBusinessId, getUserCommitteeId, isBusinessMember, isCommitteeMember } from '../utils/authorization';

export enum DocumentType {
  Receipt = 'receipt',
  Invoice = 'invoice',
  InvoiceReceipt = 'invoice_receipt',
  CreditNote = 'credit_note',
  BusinessDocument = 'business_document',
  Quote = 'quote',
  PurchaseOrder = 'purchase_order',
  CheckReturn = 'check_return',
  BalanceCancellation = 'balance_cancellation',
  DeliveryNote = 'delivery_note',
  Order = 'order',
  BusinessAccount = 'business_account',
  Retainer = 'retainer',
  Deposit = 'deposit',
  DepositReceipt = 'deposit_receipt'
}

@Entity<DocumentSeries>('document_series', {
  allowApiRead: (series, c) => {
    if (isAdmin()) return true;
    if (!series) return true;
    if (series.businessId) return isBusinessMember(series.businessId);
    if (series.committeeId) return isCommitteeMember();
    return false;
  },
  allowApiInsert: () => isAdmin() || isBusinessMember('') || isCommitteeMember(),
  allowApiUpdate: () => isAdmin() || isBusinessMember('') || isCommitteeMember(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    if (isAdmin()) return {};
    const userBusinessId = getUserBusinessId();
    const userCommitteeId = getUserCommitteeId();
    if (userBusinessId) {
      return { businessId: userBusinessId } as EntityFilter<DocumentSeries>;
    }
    if (userCommitteeId) {
      return { committeeId: userCommitteeId } as EntityFilter<DocumentSeries>;
    }
    return {};
  }
})
export class DocumentSeries extends IdEntity {
  @Fields.uuid({ allowNull: true, dbName: 'business_id' })
  businessId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'committee_id' })
  committeeId?: string;

  @Fields.string({ validate: Validators.required, dbName: 'document_type' })
  documentType: DocumentType = DocumentType.Receipt;

  @Fields.string({ validate: Validators.required, dbName: 'series_name' })
  seriesName = '';

  @Fields.string({ allowNull: true })
  prefix?: string;

  @Fields.number({ dbName: 'current_number' })
  currentNumber = 0;

  @Fields.number({ dbName: 'start_number' })
  startNumber = 1;

  @Fields.boolean({ dbName: 'is_active', defaultValue: true })
  isActive = true;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<DocumentSeries, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toOne<DocumentSeries, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}


