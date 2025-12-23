import { makeAutoObservable, runInAction } from 'mobx';
import { PaymentModel } from './payment.model';
import { paymentService } from './payment.service';
import { IPayment } from './payment.interface';

export class PaymentStore {
  payments: PaymentModel[] = [];
  currentPayment: PaymentModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadPayments(apartmentId?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const payments = await paymentService.getAll(apartmentId);
      runInAction(() => {
        this.payments = payments.map(p => new PaymentModel(p));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load payments';
        this.isLoading = false;
      });
    }
  }

  async loadPayment(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const payment = await paymentService.getById(id);
      runInAction(() => {
        this.currentPayment = new PaymentModel(payment);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load payment';
        this.isLoading = false;
      });
    }
  }

  async createPayment(data: Partial<IPayment>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const payment = await paymentService.create(data);
      runInAction(() => {
        this.payments.push(new PaymentModel(payment));
        this.isLoading = false;
      });
      return payment;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to create payment';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updatePayment(id: string, data: Partial<IPayment>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const payment = await paymentService.update(id, data);
      runInAction(() => {
        const index = this.payments.findIndex(p => p.id === id);
        if (index !== -1) {
          this.payments[index] = new PaymentModel(payment);
        }
        if (this.currentPayment?.id === id) {
          this.currentPayment = new PaymentModel(payment);
        }
        this.isLoading = false;
      });
      return payment;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to update payment';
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
      await paymentService.delete(id);
      runInAction(() => {
        this.payments = this.payments.filter(p => p.id !== id);
        if (this.currentPayment?.id === id) {
          this.currentPayment = null;
        }
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to delete payment';
        this.isLoading = false;
      });
      throw error;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const paymentStore = new PaymentStore();






