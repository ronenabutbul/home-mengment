import { IDocumentPayment } from './document-payment.interface';

export class DocumentPaymentModel implements IDocumentPayment {
  id: string = '';
  documentId: string = '';
  documentType: string = '';
  paymentMethod: 'cash' | 'check' | 'credit_card' | 'bank_transfer' | 'paypal' | 'payment_app' | 'barter' | 'deductions' = 'cash';
  amount: number = 0;
  paymentDate?: Date;
  paymentDetails: any = {};
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(data?: Partial<IDocumentPayment>) {
    if (data) {
      Object.assign(this, data);
      if (data.paymentDate) this.paymentDate = new Date(data.paymentDate);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
    }
  }
}

