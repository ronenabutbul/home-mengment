import { makeAutoObservable, runInAction } from 'mobx';
import { ReceiptModel } from './receipt.model';
import { receiptService } from './receipt.service';
import { IReceipt } from './receipt.interface';

export class ReceiptStore {
  receipts: ReceiptModel[] = [];
  currentReceipt: ReceiptModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadReceipts(apartmentId?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const receipts = await receiptService.getAll(apartmentId);
      runInAction(() => {
        this.receipts = receipts.map(r => new ReceiptModel(r));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load receipts';
        this.isLoading = false;
      });
    }
  }

  async loadReceipt(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const receipt = await receiptService.getById(id);
      runInAction(() => {
        this.currentReceipt = new ReceiptModel(receipt);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load receipt';
        this.isLoading = false;
      });
    }
  }

  async createReceipt(data: Partial<IReceipt>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const receipt = await receiptService.create(data);
      runInAction(() => {
        // Don't push here - let loadReceipts() handle it to avoid duplicates
        // The caller should call loadReceipts() after creation
        this.isLoading = false;
      });
      return receipt;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to create receipt';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateReceipt(id: string, data: Partial<IReceipt>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const receipt = await receiptService.update(id, data);
      runInAction(() => {
        const index = this.receipts.findIndex(r => r.id === id);
        if (index !== -1) {
          this.receipts[index] = new ReceiptModel(receipt);
        }
        if (this.currentReceipt?.id === id) {
          this.currentReceipt = new ReceiptModel(receipt);
        }
        this.isLoading = false;
      });
      return receipt;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to update receipt';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteReceipt(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await receiptService.delete(id);
      runInAction(() => {
        this.receipts = this.receipts.filter(r => r.id !== id);
        if (this.currentReceipt?.id === id) {
          this.currentReceipt = null;
        }
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to delete receipt';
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

export const receiptStore = new ReceiptStore();

