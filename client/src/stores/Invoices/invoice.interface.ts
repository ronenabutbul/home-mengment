export interface IInvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  sku?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInvoice {
  id: string;
  businessId: string;
  customerId?: string;
  number: number;
  date: Date;
  dueDate?: Date;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  description?: string;
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  paymentStatus: 'unpaid' | 'partial' | 'paid';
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
  requiresAllocation: boolean;
  documentType?: 'invoice' | 'invoice_receipt' | 'receipt';
  cancelledDocumentId?: string;
  isCancellation?: boolean;
  cancellationDate?: Date;
  items?: IInvoiceItem[];
  createdAt: Date;
  updatedAt: Date;
  // Display fields
  customer?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    taxId?: string;
  };
}


