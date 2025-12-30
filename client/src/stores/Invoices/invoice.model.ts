import { IInvoice, IInvoiceItem } from './invoice.interface';

export class InvoiceItemModel implements IInvoiceItem {
  id: string = '';
  invoiceId: string = '';
  description: string = '';
  quantity: number = 1;
  unitPrice: number = 0;
  vatRate: number = 18.00;
  vatAmount: number = 0;
  totalAmount: number = 0;
  sku?: string;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(data?: Partial<IInvoiceItem>) {
    if (data) {
      Object.assign(this, data);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
    }
  }
}

export class InvoiceModel implements IInvoice {
  id: string = '';
  businessId: string = '';
  customerId?: string;
  number: number = 0;
  date: Date = new Date();
  dueDate?: Date;
  amount: number = 0;
  vatAmount: number = 0;
  totalAmount: number = 0;
  description?: string;
  status: 'draft' | 'sent' | 'paid' | 'cancelled' = 'draft';
  paymentStatus: 'unpaid' | 'partial' | 'paid' = 'unpaid';
  paymentMethod?: string;
  paymentDate?: Date;
  paymentReference?: string;
  pdfPath?: string;
  digitalSignature?: string;
  signaturePublicKey?: string;
  signatureAlgorithm?: string;
  signatureTimestamp?: Date;
  taxDetails?: any;
  allocationNumber?: string;
  seriesId?: string;
  requiresAllocation: boolean = false;
  documentType?: 'invoice' | 'invoice_receipt' | 'receipt';
  cancelledDocumentId?: string;
  isCancellation?: boolean;
  cancellationDate?: Date;
  items?: IInvoiceItem[];
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  customer?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    taxId?: string;
  };

  constructor(data?: Partial<IInvoice>) {
    if (data) {
      Object.assign(this, data);
      if (data.date) this.date = new Date(data.date);
      if (data.dueDate) this.dueDate = new Date(data.dueDate);
      if (data.paymentDate) this.paymentDate = new Date(data.paymentDate);
      if (data.signatureTimestamp) this.signatureTimestamp = new Date(data.signatureTimestamp);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
      if (data.items) {
        this.items = data.items.map(item => new InvoiceItemModel(item));
      }
    }
  }
}

