import { remult } from 'remult';
import { Invoice, InvoiceStatus } from '../entities/Invoice';
import { InvoiceItem } from '../entities/InvoiceItem';
import { pool } from '../remult.config';
import { Business, BusinessType } from '../entities/Business';
import { documentNumberingService } from './document-numbering.service';
import { DocumentType } from '../entities/DocumentSeries';
import { allocationNumberService } from './allocation-number.service';
import { fileStorageService } from './file-storage.service';

export class InvoiceService {
  private invoiceRepo = remult.repo(Invoice);
  private invoiceItemRepo = remult.repo(InvoiceItem);

  async getNextInvoiceNumber(businessId: string): Promise<number> {
    const series = await documentNumberingService.getOrCreateDefaultSeries(
      businessId,
      undefined,
      DocumentType.Invoice
    );
    return await documentNumberingService.getNextNumber(series.id);
  }

  async createInvoice(data: {
    businessId: string;
    customerId?: string;
    date: Date;
    dueDate?: Date;
    description?: string;
    notes?: string;
    currency?: string;
    incomeType?: string;
    purchaseOrder?: string;
    discountPercent?: number;
    discountAmount?: number;
    rounding?: number;
    items: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
      vatRate?: number;
      sku?: string;
    }>;
  }): Promise<Invoice> {
    // Validate business is authorized dealer
    const business = await remult.repo(Business).findId(data.businessId);
    if (business.type !== BusinessType.AuthorizedDealer) {
      throw new Error('Invoices can only be created for authorized dealers');
    }

    const vatRate = business.vatRate || 18.00;

    // Calculate amounts
    let totalAmount = 0;
    let totalVat = 0;

    const invoiceItems = data.items.map(item => {
      const itemVatRate = item.vatRate || vatRate;
      const itemAmount = item.quantity * item.unitPrice;
      const itemVat = itemAmount * (itemVatRate / 100);
      const itemTotal = itemAmount + itemVat;

      totalAmount += itemAmount;
      totalVat += itemVat;

      return {
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        vatRate: itemVatRate,
        vatAmount: itemVat,
        totalAmount: itemTotal,
        sku: item.sku
      };
    });

    // Apply discount
    const discountPercent = data.discountPercent || 0;
    const discountAmount = data.discountAmount || 0;
    let amountAfterDiscount = totalAmount;
    
    if (discountPercent > 0) {
      amountAfterDiscount = totalAmount * (1 - discountPercent / 100);
    } else if (discountAmount > 0) {
      amountAfterDiscount = totalAmount - discountAmount;
    }

    // Recalculate VAT on discounted amount
    const vatAfterDiscount = amountAfterDiscount * (vatRate / 100);
    let invoiceTotal = amountAfterDiscount + vatAfterDiscount;

    // Apply rounding
    const rounding = data.rounding || 0;
    invoiceTotal = Math.round((invoiceTotal + rounding) * 100) / 100;

    // Get or create document series
    const series = await documentNumberingService.getOrCreateDefaultSeries(
      data.businessId,
      undefined,
      DocumentType.Invoice
    );

    // Get next number from series
    const invoiceNumber = await documentNumberingService.getNextNumber(series.id);

    // Check if allocation number is required
    const requiresAllocation = allocationNumberService.requiresAllocation(invoiceTotal);
    let allocationNumber: string | undefined;

    if (requiresAllocation) {
      // Try to get available allocation number
      const availableAllocation = await allocationNumberService.getAvailableAllocationNumber(
        data.businessId
      );

      if (!availableAllocation) {
        throw new Error(
          'חשבונית מעל 20,000 ש"ח דורשת מספר הקצאה. יש להוסיף מספר הקצאה לפני יצירת החשבונית.'
        );
      }

      allocationNumber = availableAllocation.allocationNumber;
    }

    // Ensure business directories exist
    await fileStorageService.ensureBusinessDirectories(data.businessId);

    // Create invoice
    const invoice = await this.invoiceRepo.insert({
      businessId: data.businessId,
      customerId: data.customerId,
      number: invoiceNumber,
      date: data.date,
      dueDate: data.dueDate,
      amount: amountAfterDiscount,
      vatAmount: vatAfterDiscount,
      totalAmount: invoiceTotal,
      description: data.description,
      notes: data.notes,
      currency: data.currency || 'ILS',
      incomeType: data.incomeType,
      purchaseOrder: data.purchaseOrder,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      rounding: rounding,
      status: InvoiceStatus.Draft,
      seriesId: series.id,
      requiresAllocation: requiresAllocation,
      allocationNumber: allocationNumber,
      documentType: DocumentType.Invoice
    });

    // Create invoice items
    for (const item of invoiceItems) {
      await this.invoiceItemRepo.insert({
        invoiceId: invoice.id,
        ...item
      });
    }

    // If allocation number was used, mark it as used
    if (requiresAllocation && allocationNumber) {
      const allocation = await allocationNumberService.getAvailableAllocationNumber(
        data.businessId,
        invoice.id
      );
      if (allocation) {
        await allocationNumberService.assignAllocationNumber(invoice.id, allocation.id);
      }
    }

    return invoice;
  }

  async generateInvoicePDF(invoiceId: string): Promise<string> {
    // TODO: Implement PDF generation for invoices
    // Similar to receipt PDF generation
    const invoice = await this.invoiceRepo.findId(invoiceId);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    // For now, return empty string - will be implemented later
    return '';
  }
}

export const invoiceService = new InvoiceService();

