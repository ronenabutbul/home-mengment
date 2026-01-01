import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Business } from './Business';
import { Customer } from './Customer';
import { DocumentSeries } from './DocumentSeries';
import { InvoiceItem } from './InvoiceItem';
import { isAdmin, getUserBusinessId, isBusinessMember, isAuthenticated } from '../utils/authorization';
import { InvoiceStatus, InvoicePaymentStatus } from './Invoice';

@Entity<InvoiceReceipt>('invoices', {
  allowApiRead: (invoiceReceipt, c) => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) return false; // User must have a current business
    if (!invoiceReceipt) return true; // For getAll requests, apiPrefilter will handle filtering
    return isBusinessMember(invoiceReceipt.businessId);
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    if (isAdmin()) return { documentType: 'invoice_receipt' } as EntityFilter<InvoiceReceipt>;
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      // Return filter that matches nothing if user has no business
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<InvoiceReceipt>;
    }
    return { 
      businessId: userBusinessId,
      documentType: 'invoice_receipt'
    } as EntityFilter<InvoiceReceipt>;
  }
})
export class InvoiceReceipt extends IdEntity {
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

  @Fields.string({ dbName: 'document_type', defaultValue: 'invoice_receipt' })
  documentType: 'invoice_receipt' = 'invoice_receipt';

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

  @Relations.toOne<InvoiceReceipt, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toOne<InvoiceReceipt, Customer>(() => Customer, 'customerId')
  customer?: Customer;

  @Relations.toOne<InvoiceReceipt, DocumentSeries>(() => DocumentSeries, 'seriesId')
  series?: DocumentSeries;

  @Relations.toMany<InvoiceReceipt, InvoiceItem>(() => InvoiceItem, 'invoiceId')
  items?: InvoiceItem[];
}



