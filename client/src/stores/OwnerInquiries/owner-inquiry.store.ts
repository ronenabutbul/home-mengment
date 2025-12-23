import { makeAutoObservable, runInAction } from 'mobx';
import { OwnerInquiryModel } from './owner-inquiry.model';
import { ownerInquiryService } from './owner-inquiry.service';
import { IOwnerInquiry } from './owner-inquiry.interface';

export class OwnerInquiryStore {
  inquiries: OwnerInquiryModel[] = [];
  currentInquiry: OwnerInquiryModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadOwnerInquiries() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiries = await ownerInquiryService.getOwnerInquiries();
      runInAction(() => {
        this.inquiries = inquiries.map(i => new OwnerInquiryModel(i));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load inquiries';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadAllInquiries() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiries = await ownerInquiryService.getAllInquiries();
      runInAction(() => {
        this.inquiries = inquiries.map(i => new OwnerInquiryModel(i));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load inquiries';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadInquiry(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiry = await ownerInquiryService.getInquiryById(id);
      runInAction(() => {
        this.currentInquiry = new OwnerInquiryModel(inquiry);
        this.isLoading = false;
      });
      return this.currentInquiry;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load inquiry';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createInquiry(data: {
    apartmentId: string;
    subject: string;
    customSubject?: string;
    content: string;
  }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiry = await ownerInquiryService.createInquiry(data);
      runInAction(() => {
        this.inquiries.unshift(new OwnerInquiryModel(inquiry));
        this.isLoading = false;
      });
      return inquiry;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to create inquiry';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateInquiry(id: string, data: { status?: string; response?: string }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiry = await ownerInquiryService.updateInquiry(id, data);
      runInAction(() => {
        const index = this.inquiries.findIndex(i => i.id === id);
        if (index !== -1) {
          this.inquiries[index] = new OwnerInquiryModel(inquiry);
        }
        if (this.currentInquiry?.id === id) {
          this.currentInquiry = new OwnerInquiryModel(inquiry);
        }
        this.isLoading = false;
      });
      return inquiry;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to update inquiry';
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

  async markAsViewed(id: string) {
    try {
      await ownerInquiryService.markAsViewed(id);
    } catch (error: any) {
      console.error('Failed to mark inquiry as viewed:', error);
      // Don't throw - this is not critical
    }
  }

  clearCurrentInquiry() {
    runInAction(() => {
      this.currentInquiry = null;
    });
  }
}

export const ownerInquiryStore = new OwnerInquiryStore();

