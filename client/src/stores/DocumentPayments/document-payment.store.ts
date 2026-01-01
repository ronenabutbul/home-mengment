import { makeAutoObservable, runInAction } from 'mobx';
import { documentPaymentService, CreatePaymentData } from './document-payment.service';
import { DocumentPaymentModel, IDocumentPayment } from './document-payment.model';

export class DocumentPaymentStore {
  payments: DocumentPaymentModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadPayments(documentId: string, documentType: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const data = await documentPaymentService.getByDocument(documentId, documentType);
      runInAction(() => {
        this.payments = data.map(p => new DocumentPaymentModel(p));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
    }
  }

  async createPayment(data: CreatePaymentData) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const payment = await documentPaymentService.create(data);
      runInAction(() => {
        this.payments.push(new DocumentPaymentModel(payment));
        this.isLoading = false;
      });
      return payment;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deletePayment(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await documentPaymentService.delete(id);
      runInAction(() => {
        this.payments = this.payments.filter(p => p.id !== id);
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

  getTotalPaid(): number {
    return this.payments.reduce((sum, payment) => sum + payment.amount, 0);
  }

  clearPayments() {
    this.payments = [];
    this.error = null;
  }
}

export const documentPaymentStore = new DocumentPaymentStore();

