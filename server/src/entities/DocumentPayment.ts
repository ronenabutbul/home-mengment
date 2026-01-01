import { Entity, Fields, IdEntity, Validators, EntityFilter } from 'remult';
import { isAdmin, getUserBusinessId, isBusinessMember } from '../utils/authorization';

export enum PaymentMethod {
  Cash = 'cash',
  Check = 'check',
  CreditCard = 'credit_card',
  BankTransfer = 'bank_transfer',
  PayPal = 'paypal',
  PaymentApp = 'payment_app',
  Barter = 'barter',
  Deductions = 'deductions'
}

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

@Entity<DocumentPayment>('document_payments', {
  allowApiRead: (payment, c) => {
    if (isAdmin()) return true;
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) return false;
    // For getAll requests, apiPrefilter will handle filtering
    if (!payment) return true;
    // We need to check if the document belongs to the user's business
    // This will be handled by apiPrefilter
    return true;
  },
  allowApiInsert: () => isAdmin() || isBusinessMember(''),
  allowApiUpdate: () => isAdmin() || isBusinessMember(''),
  allowApiDelete: () => isAdmin() || isBusinessMember(''),
  apiPrefilter: () => {
    if (isAdmin()) return {};
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<DocumentPayment>;
    }
    // Note: We can't filter by businessId directly here since document_payments doesn't have businessId
    // We'll need to filter in the service layer by joining with the document table
    return {} as EntityFilter<DocumentPayment>;
  }
})
export class DocumentPayment extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'document_id' })
  documentId = '';

  @Fields.string({ validate: Validators.required, dbName: 'document_type' })
  documentType = '';

  @Fields.string({ validate: Validators.required, dbName: 'payment_method' })
  paymentMethod: PaymentMethod = PaymentMethod.Cash;

  @Fields.number({ validate: Validators.required })
  amount = 0;

  @Fields.dateOnly({ allowNull: true, dbName: 'payment_date' })
  paymentDate?: Date;

  @Fields.object({ validate: Validators.required, dbName: 'payment_details' })
  paymentDetails: PaymentDetails = {};

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();
}

