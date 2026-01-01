import { remult } from 'remult';
import { DocumentPayment, PaymentMethod, PaymentDetails } from '../entities/DocumentPayment';
import { Invoice } from '../entities/Invoice';
import { pool } from '../remult.config';
import { getUserBusinessId, isBusinessMember } from '../utils/authorization';

export class DocumentPaymentService {
  private paymentRepo = remult.repo(DocumentPayment);

  /**
   * Validates payment details based on payment method
   * Returns array of missing required fields
   */
  validatePaymentDetails(paymentMethod: PaymentMethod, details: PaymentDetails): string[] {
    const missing: string[] = [];

    switch (paymentMethod) {
      case PaymentMethod.Check:
        if (!details.bank) missing.push('בנק');
        if (!details.branch) missing.push('סניף');
        if (!details.accountNumber) missing.push('מספר חשבון');
        if (!details.checkNumber) missing.push('מספר שיק');
        if (!details.checkDate) missing.push('תאריך שיק');
        break;

      case PaymentMethod.Cash:
        // Receipt number is optional
        break;

      case PaymentMethod.CreditCard:
        if (!details.transactionId) missing.push('מספר עסקה');
        // last4Digits and cardType are optional
        break;

      case PaymentMethod.BankTransfer:
        if (!details.bank) missing.push('בנק');
        if (!details.branch) missing.push('סניף');
        if (!details.accountNumber) missing.push('מספר חשבון');
        if (!details.reference) missing.push('מספר הפניה');
        if (!details.transferDate) missing.push('תאריך העברה');
        break;

      case PaymentMethod.PayPal:
        if (!details.transactionId) missing.push('מספר עסקה');
        // email is optional
        break;

      case PaymentMethod.PaymentApp:
        if (!details.appName) missing.push('שם האפליקציה');
        if (!details.transactionId) missing.push('מספר עסקה');
        break;

      case PaymentMethod.Barter:
        if (!details.description) missing.push('תיאור');
        break;

      case PaymentMethod.Deductions:
        if (!details.deductionType) missing.push('סוג ניכוי');
        if (!details.description) missing.push('תיאור');
        break;
    }

    return missing;
  }

  /**
   * Creates a payment for a document
   */
  async createPayment(data: {
    documentId: string;
    documentType: string;
    paymentMethod: PaymentMethod;
    amount: number;
    paymentDate?: Date;
    paymentDetails: PaymentDetails;
  }): Promise<DocumentPayment> {
    // Validate payment details
    const missing = this.validatePaymentDetails(data.paymentMethod, data.paymentDetails);
    if (missing.length > 0) {
      throw new Error(`שדות חסרים: ${missing.join(', ')}`);
    }

    // Verify document exists and user has access
    if (data.documentType === 'invoice' || data.documentType === 'invoice_receipt') {
      const invoice = await remult.repo(Invoice).findId(data.documentId);
      if (!invoice) {
        throw new Error('מסמך לא נמצא');
      }

      const userBusinessId = getUserBusinessId();
      if (!userBusinessId || invoice.businessId !== userBusinessId) {
        throw new Error('אין הרשאה למסמך זה');
      }
    }

    // Create payment
    return await this.paymentRepo.insert({
      documentId: data.documentId,
      documentType: data.documentType,
      paymentMethod: data.paymentMethod,
      amount: data.amount,
      paymentDate: data.paymentDate,
      paymentDetails: data.paymentDetails
    });
  }

  /**
   * Gets all payments for a document
   */
  async getPaymentsByDocument(documentId: string, documentType: string): Promise<DocumentPayment[]> {
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      throw new Error('אין הרשאה');
    }

    // Verify document exists and user has access
    if (documentType === 'invoice' || documentType === 'invoice_receipt') {
      const invoice = await remult.repo(Invoice).findId(documentId);
      if (!invoice) {
        throw new Error('מסמך לא נמצא');
      }
      if (invoice.businessId !== userBusinessId) {
        throw new Error('אין הרשאה למסמך זה');
      }
    }

    // Get payments
    const payments = await this.paymentRepo.find({
      where: {
        documentId: documentId,
        documentType: documentType
      }
    });

    return payments;
  }

  /**
   * Deletes a payment
   */
  async deletePayment(paymentId: string): Promise<void> {
    const payment = await this.paymentRepo.findId(paymentId);
    if (!payment) {
      throw new Error('תשלום לא נמצא');
    }

    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      throw new Error('אין הרשאה');
    }

    // Verify document exists and user has access
    if (payment.documentType === 'invoice' || payment.documentType === 'invoice_receipt') {
      const invoice = await remult.repo(Invoice).findId(payment.documentId);
      if (!invoice) {
        throw new Error('מסמך לא נמצא');
      }
      if (invoice.businessId !== userBusinessId) {
        throw new Error('אין הרשאה למסמך זה');
      }
    }

    await this.paymentRepo.delete(payment);
  }

  /**
   * Calculates total paid amount for a document
   */
  async getTotalPaid(documentId: string, documentType: string): Promise<number> {
    const payments = await this.getPaymentsByDocument(documentId, documentType);
    return payments.reduce((sum, payment) => sum + payment.amount, 0);
  }
}

export const documentPaymentService = new DocumentPaymentService();

