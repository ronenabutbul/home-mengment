export interface IDocumentSeries {
  id: string;
  businessId?: string;
  committeeId?: string;
  documentType: 'receipt' | 'invoice' | 'invoice_receipt' | 'credit_note' | 'business_document';
  seriesName: string;
  prefix?: string;
  currentNumber: number;
  startNumber: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}


