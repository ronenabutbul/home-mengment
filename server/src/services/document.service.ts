import { remult } from 'remult';
import { Invoice } from '../entities/Invoice';
import { InvoiceItem } from '../entities/InvoiceItem';
import { Customer } from '../entities/Customer';
import { Business } from '../entities/Business';
import { documentPaymentService } from './document-payment.service';
import { getUserBusinessId } from '../utils/authorization';

export interface DocumentPreviewData {
  document: {
    id?: string;
    number: number;
    date: Date;
    dueDate?: Date;
    customer?: {
      id: string;
      name: string;
      taxId?: string;
      address?: string;
      city?: string;
      postalCode?: string;
    };
    business: {
      id: string;
      name: string;
      taxId?: string;
      businessAddress?: string;
    };
    items: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
      vatRate: number;
      vatAmount: number;
      totalAmount: number;
      sku?: string;
    }>;
    amount: number;
    vatAmount: number;
    totalAmount: number;
    discountPercent: number;
    discountAmount: number;
    rounding: number;
    currency: string;
    notes?: string;
    documentType: string;
  };
  payments: Array<{
    paymentMethod: string;
    amount: number;
    paymentDate?: Date;
    paymentDetails: any;
  }>;
}

export class DocumentService {
  /**
   * Gets preview data for a document
   */
  async getDocumentPreview(documentId: string, documentType: string): Promise<DocumentPreviewData> {
    const userBusinessId = getUserBusinessId();
    if (!userBusinessId) {
      throw new Error('אין הרשאה');
    }

    if (documentType === 'invoice' || documentType === 'invoice_receipt') {
      const invoice = await remult.repo(Invoice).findId(documentId);
      if (!invoice) {
        throw new Error('מסמך לא נמצא');
      }
      if (invoice.businessId !== userBusinessId) {
        throw new Error('אין הרשאה למסמך זה');
      }

      // Load related data
      const items = await remult.repo(InvoiceItem).find({
        where: { invoiceId: invoice.id }
      });

      const customer = invoice.customerId
        ? await remult.repo(Customer).findId(invoice.customerId)
        : undefined;

      const business = await remult.repo(Business).findId(invoice.businessId);

      // Load payments
      const payments = await documentPaymentService.getPaymentsByDocument(
        invoice.id,
        documentType
      );

      return {
        document: {
          id: invoice.id,
          number: invoice.number,
          date: invoice.date,
          dueDate: invoice.dueDate,
          customer: customer
            ? {
                id: customer.id,
                name: customer.name,
                taxId: customer.taxId,
                address: customer.address,
                city: customer.city,
                postalCode: customer.postalCode
              }
            : undefined,
          business: {
            id: business.id,
            name: business.name,
            taxId: business.taxId,
            businessAddress: business.businessAddress
          },
          items: items.map(item => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            vatRate: item.vatRate,
            vatAmount: item.vatAmount,
            totalAmount: item.totalAmount,
            sku: item.sku
          })),
          amount: invoice.amount,
          vatAmount: invoice.vatAmount,
          totalAmount: invoice.totalAmount,
          discountPercent: invoice.discountPercent || 0,
          discountAmount: invoice.discountAmount || 0,
          rounding: invoice.rounding || 0,
          currency: invoice.currency || 'ILS',
          notes: invoice.notes,
          documentType: invoice.documentType || 'invoice'
        },
        payments: payments.map(payment => ({
          paymentMethod: payment.paymentMethod,
          amount: payment.amount,
          paymentDate: payment.paymentDate,
          paymentDetails: payment.paymentDetails
        }))
      };
    }

    throw new Error('סוג מסמך לא נתמך');
  }

  /**
   * Generates PDF for a document
   * TODO: Implement PDF generation using a library like pdfkit or puppeteer
   */
  async generateDocumentPDF(documentId: string, documentType: string): Promise<Buffer> {
    const previewData = await this.getDocumentPreview(documentId, documentType);
    
    // TODO: Implement actual PDF generation
    // For now, return empty buffer
    // This should use a PDF library to generate the document
    throw new Error('יצירת PDF עדיין לא מיושמת');
  }

  /**
   * Sends document by email
   * TODO: Implement email sending
   */
  async sendDocumentByEmail(
    documentId: string,
    documentType: string,
    email: string,
    subject?: string,
    message?: string
  ): Promise<void> {
    // TODO: Implement email sending
    // This should:
    // 1. Generate PDF
    // 2. Send email with PDF attachment
    // 3. Use email service (e.g., nodemailer, sendgrid, etc.)
    throw new Error('שליחת מייל עדיין לא מיושמת');
  }
}

export const documentService = new DocumentService();

