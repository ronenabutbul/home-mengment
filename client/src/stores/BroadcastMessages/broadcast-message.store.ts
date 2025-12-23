import { makeAutoObservable, runInAction } from 'mobx';
import { BroadcastMessageModel } from './broadcast-message.model';
import { broadcastMessageService } from './broadcast-message.service';
import { IBroadcastMessage } from './broadcast-message.interface';
import { userStore } from '../Users/user.store';

export class BroadcastMessageStore {
  messages: BroadcastMessageModel[] = [];
  unreadCount: number = 0;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadMessages() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const messages = await broadcastMessageService.getAll();
      runInAction(() => {
        this.messages = messages.map(m => new BroadcastMessageModel(m));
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

  async loadOwnerMessages() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const messages = await broadcastMessageService.getOwnerMessages();
      runInAction(() => {
        this.messages = messages.map(m => new BroadcastMessageModel(m));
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

  async createMessage(data: { title: string; content: string; isUrgent?: boolean }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const message = await broadcastMessageService.create(data);
      runInAction(() => {
        this.messages.unshift(new BroadcastMessageModel(message));
        this.isLoading = false;
      });
      return message;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to create message';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async markAsRead(id: string) {
    try {
      await broadcastMessageService.markAsRead(id);
      runInAction(() => {
        const message = this.messages.find(m => m.id === id);
        if (message) {
          message.isRead = true;
          // Also update readByOwners array
          if (!message.readByOwners) {
            message.readByOwners = [];
          }
          // Get current user's ownerId to add to readByOwners
          const ownerId = userStore.currentUser?.ownerId;
          if (ownerId && !message.readByOwners.includes(ownerId)) {
            message.readByOwners.push(ownerId);
          }
        }
        if (this.unreadCount > 0) {
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        }
      });
    } catch (error: any) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  }

  async loadUnreadCount() {
    try {
      const count = await broadcastMessageService.getUnreadCount();
      runInAction(() => {
        this.unreadCount = count;
      });
      return count;
    } catch (error: any) {
      console.error('Failed to load unread count:', error);
      return 0;
    }
  }

  async getViewers(id: string) {
    try {
      return await broadcastMessageService.getViewers(id);
    } catch (error: any) {
      console.error('Failed to get viewers:', error);
      throw error;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const broadcastMessageStore = new BroadcastMessageStore();


