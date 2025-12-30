import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { Customer } from './Customer';
import { DocumentSeries } from './DocumentSeries';
import { InvoiceItem } from './InvoiceItem';
import { isAdmin, getUserBusinessId, isBusinessMember } from '../utils/authorization';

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
  allowApiRead: (invoice, c) => {
    if (isAdmin()) return true;
    if (!invoice) return true;
    return isBusinessMember(invoice.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userBusinessId = getUserBusinessId();
    if (isAdmin() || !userBusinessId) return {};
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

  @Fields.string()
  status: InvoiceStatus = InvoiceStatus.Draft;

  @Fields.string({ dbName: 'payment_status' })
  paymentStatus: InvoicePaymentStatus = InvoicePaymentStatus.Unpaid;

  @Fields.string({ allowNull: true, dbName: 'payment_method' })
  paymentMethod?: string;

  @Fields.dateOnly({ allowNull: true, dbName: 'payment_date' })
  paymentDate?: Date;

  @Fields.string({ allowNull: true, dbName: 'payment_reference' })
  paymentReference?: string;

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

  @Fields.string({ allowNull: true, dbName: 'document_type' })
  documentType?: 'invoice' | 'invoice_receipt' | 'receipt';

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

