import { makeAutoObservable, runInAction } from 'mobx';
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
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const data = await invoiceService.getAll();
      runInAction(() => {
        this.invoices = data.map(i => new InvoiceModel(i));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
    }
  }

  async getInvoiceById(id: string): Promise<IInvoice> {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const invoice = await invoiceService.getById(id);
      runInAction(() => {
        this.isLoading = false;
      });
      return invoice;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createInvoice(data: Partial<IInvoice>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const invoice = await invoiceService.create(data);
      runInAction(() => {
        this.invoices.push(new InvoiceModel(invoice));
        this.isLoading = false;
      });
      return invoice;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateInvoice(id: string, data: Partial<IInvoice>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const invoice = await invoiceService.update(id, data);
      runInAction(() => {
        const index = this.invoices.findIndex(i => i.id === id);
        if (index !== -1) {
          this.invoices[index] = new InvoiceModel(invoice);
        }
        this.isLoading = false;
      });
      return invoice;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteInvoice(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await invoiceService.delete(id);
      runInAction(() => {
        this.invoices = this.invoices.filter(i => i.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async previewInvoice(id: string, documentType: string = 'invoice') {
    try {
      return await invoiceService.previewInvoice(id, documentType);
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
      });
      throw error;
    }
  }

  async generatePDF(id: string, documentType: string = 'invoice'): Promise<Blob> {
    try {
      return await invoiceService.generatePDFNew(id, documentType);
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
      });
      throw error;
    }
  }

  async sendByEmail(id: string, documentType: string, email: string, subject?: string, message?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await invoiceService.sendByEmail(id, documentType, email, subject, message);
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }
}

export const invoiceStore = new InvoiceStore();




