import { makeAutoObservable, runInAction } from 'mobx';
import { CommitteeInquiryModel } from './committee-inquiry.model';
import { committeeInquiryService } from './committee-inquiry.service';
import { ICommitteeInquiry } from './committee-inquiry.interface';

export class CommitteeInquiryStore {
  inquiries: CommitteeInquiryModel[] = [];
  currentInquiry: CommitteeInquiryModel | null = null;
  unreadCount: number = 0;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadAllInquiries() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiries = await committeeInquiryService.getAll();
      runInAction(() => {
        this.inquiries = inquiries.map(i => new CommitteeInquiryModel(i));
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

  async loadOwnerInquiries() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiries = await committeeInquiryService.getOwnerInquiries();
      runInAction(() => {
        this.inquiries = inquiries.map(i => new CommitteeInquiryModel(i));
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

  async createInquiry(data: {
    ownerId: string;
    subject: string;
    content: string;
  }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const inquiry = await committeeInquiryService.createInquiry(data);
      runInAction(() => {
        this.inquiries.unshift(new CommitteeInquiryModel(inquiry));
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

  async markAsViewed(id: string) {
    try {
      await committeeInquiryService.markAsViewed(id);
      runInAction(() => {
        const inquiry = this.inquiries.find(i => i.id === id);
        if (inquiry) {
          inquiry.isRead = true;
          inquiry.lastViewedByOwner = new Date();
        }
        if (this.unreadCount > 0) {
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        }
      });
    } catch (error: any) {
      console.error('Failed to mark inquiry as viewed:', error);
      throw error;
    }
  }

  async loadUnreadCount() {
    try {
      const count = await committeeInquiryService.getUnreadCount();
      runInAction(() => {
        this.unreadCount = count;
      });
      return count;
    } catch (error: any) {
      console.error('Failed to load unread count:', error);
      return 0;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const committeeInquiryStore = new CommitteeInquiryStore();







