import { makeAutoObservable, runInAction } from 'mobx';
import { InquiryMessageModel } from './inquiry-message.model';
import { inquiryMessageService } from './inquiry-message.service';
import { IInquiryMessage } from './inquiry-message.interface';

export class InquiryMessageStore {
  messages: Map<string, InquiryMessageModel[]> = new Map(); // inquiryId -> messages[]
  unreadCount: number = 0; // For committee - unread messages
  ownerUnreadCount: number = 0; // For owners - unread messages
  newInquiriesCount: number = 0; // For committee - new/open inquiries
  statusChangesCount: number = 0; // For owners - inquiries with status changes
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadMessages(inquiryId: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const messages = await inquiryMessageService.getMessages(inquiryId);
      runInAction(() => {
        this.messages.set(inquiryId, messages.map(m => new InquiryMessageModel(m)));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load messages';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async sendMessage(inquiryId: string, content: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const message = await inquiryMessageService.sendMessage(inquiryId, content);
      runInAction(() => {
        const messages = this.messages.get(inquiryId) || [];
        messages.push(new InquiryMessageModel(message));
        this.messages.set(inquiryId, messages);
        this.isLoading = false;
      });
      return message;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to send message';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async markAsRead(inquiryId: string, messageId: string, updateCountImmediately: boolean = true) {
    try {
      await inquiryMessageService.markAsRead(inquiryId, messageId);
      runInAction(() => {
        const messages = this.messages.get(inquiryId);
        if (messages) {
          const message = messages.find(m => m.id === messageId);
          if (message) {
            message.isRead = true;
          }
        }
        // Decrement unread count immediately for better UX (only if requested)
        if (updateCountImmediately && this.unreadCount > 0) {
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        }
      });
    } catch (error: any) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  }

  async loadUnreadCount(isOwner: boolean) {
    try {
      if (isOwner) {
        const count = await inquiryMessageService.getOwnerUnreadCount();
        runInAction(() => {
          this.ownerUnreadCount = count;
        });
        return count;
      } else {
        const count = await inquiryMessageService.getCommitteeUnreadCount();
        runInAction(() => {
          this.unreadCount = count;
        });
        return count;
      }
    } catch (error: any) {
      console.error('Failed to load unread count:', error);
      return 0;
    }
  }

  async loadNewInquiriesCount() {
    try {
      const count = await inquiryMessageService.getNewInquiriesCount();
      runInAction(() => {
        this.newInquiriesCount = count;
      });
      return count;
    } catch (error: any) {
      console.error('Failed to load new inquiries count:', error);
      return 0;
    }
  }

  async loadStatusChangesCount() {
    try {
      const count = await inquiryMessageService.getStatusChangesCount();
      runInAction(() => {
        this.statusChangesCount = count;
      });
      return count;
    } catch (error: any) {
      console.error('Failed to load status changes count:', error);
      return 0;
    }
  }

  getMessages(inquiryId: string): InquiryMessageModel[] {
    return this.messages.get(inquiryId) || [];
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const inquiryMessageStore = new InquiryMessageStore();

