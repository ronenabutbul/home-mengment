import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter, remult } from 'remult';
import { Business } from './Business';
import { Customer } from './Customer';
import { DocumentSeries } from './DocumentSeries';
import { InvoiceItem } from './InvoiceItem';
import { isAdmin, getUserBusinessId, isBusinessMember, isAuthenticated } from '../utils/authorization';

export enum InvoiceStatus {
  Draft = 'draft',
  Sent = 'sent',
  Paid = 'paid',
  Cancelled = 'cancelled'
}

export enum InvoicePaymentStatus {
  Unpaid = 'unpaid',
  Partial = 'partial',
  Paid = 'paid'
}

@Entity<Invoice>('invoices', {
  allowApiRead: () => {
    // Let apiPrefilter handle all filtering - simpler and more reliable
    if (isAdmin()) return true;
    const userBusinessId = getUserBusinessId();
    return !!userBusinessId; // User must have a business
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    if (isAdmin()) return {};
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      // Return filter that matches nothing if user has no business
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Invoice>;
    }
    return { businessId: userBusinessId } as EntityFilter<Invoice>;
  }
})
export class Invoice extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'business_id' })
  businessId = '';

  @Fields.uuid({ allowNull: true, dbName: 'customer_id' })
  customerId?: string;

  @Fields.number({ validate: Validators.required })
  number = 0;

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.dateOnly({ allowNull: true, dbName: 'due_date' })
  dueDate?: Date;

  @Fields.number({ validate: Validators.required })
  amount = 0; // Can be negative for cancellation documents

  @Fields.number({ validate: Validators.required, dbName: 'vat_amount' })
  vatAmount = 0;

  @Fields.number({ validate: Validators.required, dbName: 'total_amount' })
  totalAmount = 0;

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string({ allowNull: true })
  notes?: string;

  @Fields.string({ dbName: 'currency', defaultValue: 'ILS' })
  currency = 'ILS';

  @Fields.string({ allowNull: true, dbName: 'income_type' })
  incomeType?: string;

  @Fields.string({ allowNull: true, dbName: 'purchase_order' })
  purchaseOrder?: string;

  @Fields.number({ dbName: 'discount_percent', defaultValue: 0 })
  discountPercent = 0;

  @Fields.number({ dbName: 'discount_amount', defaultValue: 0 })
  discountAmount = 0;

  @Fields.number({ defaultValue: 0 })
  rounding = 0;

  @Fields.string()
  status: InvoiceStatus = InvoiceStatus.Draft;

  @Fields.string({ dbName: 'payment_status' })
  paymentStatus: InvoicePaymentStatus = InvoicePaymentStatus.Unpaid;

  @Fields.string({ allowNull: true, dbName: 'pdf_path' })
  pdfPath?: string;

  @Fields.string({ allowNull: true, dbName: 'digital_signature' })
  digitalSignature?: string;

  @Fields.string({ allowNull: true, dbName: 'signature_public_key' })
  signaturePublicKey?: string;

  @Fields.string({ allowNull: true, dbName: 'signature_algorithm' })
  signatureAlgorithm?: string;

  @Fields.dateOnly({ allowNull: true, dbName: 'signature_timestamp' })
  signatureTimestamp?: Date;

  @Fields.object({ allowNull: true, dbName: 'tax_details' })
  taxDetails?: any;

  @Fields.string({ allowNull: true, dbName: 'allocation_number' })
  allocationNumber?: string;

  @Fields.uuid({ allowNull: true, dbName: 'series_id' })
  seriesId?: string;

  @Fields.boolean({ dbName: 'requires_allocation' })
  requiresAllocation = false;

  @Fields.string({ dbName: 'document_type', defaultValue: 'invoice' })
  documentType: 'invoice' | 'invoice_receipt' | 'receipt' = 'invoice';

  @Fields.uuid({ allowNull: true, dbName: 'cancelled_document_id' })
  cancelledDocumentId?: string;

  @Fields.boolean({ dbName: 'is_cancellation', defaultValue: false })
  isCancellation = false;

  @Fields.dateOnly({ allowNull: true, dbName: 'cancellation_date' })
  cancellationDate?: Date;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Invoice, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toOne<Invoice, Customer>(() => Customer, 'customerId')
  customer?: Customer;

  @Relations.toOne<Invoice, DocumentSeries>(() => DocumentSeries, 'seriesId')
  series?: DocumentSeries;

  @Relations.toMany<Invoice, InvoiceItem>(() => InvoiceItem, 'invoiceId')
  items?: InvoiceItem[];
}

