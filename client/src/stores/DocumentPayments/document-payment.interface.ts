export type PaymentMethod = 
  | 'cash'
  | 'check'
  | 'credit_card'
  | 'bank_transfer'
  | 'paypal'
  | 'payment_app'
  | 'barter'
  | 'deductions';

export interface PaymentDetails {
  // For check
  bank?: string;
  branch?: string;
  accountNumber?: string;
  checkNumber?: string;
  checkDate?: Date | string;
  
  // For cash
  receiptNumber?: string;
  
  // For credit card
  cardType?: string;
  last4Digits?: string;
  transactionId?: string;
  
  // For bank transfer
  reference?: string;
  transferDate?: Date | string;
  
  // For PayPal
  email?: string;
  
  // For payment app
  appName?: string;
  
  // For barter
  description?: string;
  
  // For deductions
  deductionType?: string;
}

export interface IDocumentPayment {
  id: string;
  documentId: string;
  documentType: string;
  paymentMethod: PaymentMethod;
  amount: number;
  paymentDate?: Date;
  paymentDetails: PaymentDetails;
  createdAt: Date;
  updatedAt: Date;
}

