import { makeAutoObservable } from 'mobx';
import { invoiceService } from './invoice.service';
import { InvoiceModel, IInvoice } from './invoice.model';

export class InvoiceStore {
  invoices: InvoiceModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadInvoices() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await invoiceService.getAll();
      this.invoices = data.map(i => new InvoiceModel(i));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async createInvoice(data: Partial<IInvoice>) {
    this.isLoading = true;
    this.error = null;
    try {
      const invoice = await invoiceService.create(data);
      this.invoices.push(new InvoiceModel(invoice));
      return invoice;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateInvoice(id: string, data: Partial<IInvoice>) {
    this.isLoading = true;
    this.error = null;
    try {
      const invoice = await invoiceService.update(id, data);
      const index = this.invoices.findIndex(i => i.id === id);
      if (index !== -1) {
        this.invoices[index] = new InvoiceModel(invoice);
      }
      return invoice;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteInvoice(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await invoiceService.delete(id);
      this.invoices = this.invoices.filter(i => i.id !== id);
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const invoiceStore = new InvoiceStore();



