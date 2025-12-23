import { makeAutoObservable, runInAction } from 'mobx';
import { MessageModel } from './message.model';
import { messageService } from './message.service';
import { IMessage } from './message.interface';

export class MessageStore {
  messages: MessageModel[] = [];
  currentMessage: MessageModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadMessages(committeeId?: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const messages = await messageService.getAll(committeeId);
      const currentUserId = userStore.currentUser?.id;
      runInAction(() => {
        // Compute isRead for each message
        this.messages = messages.map(m => {
          const isRead = m.readByUsers?.includes(currentUserId || '') || false;
          return new MessageModel({ ...m, isRead });
        });
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load messages';
        this.isLoading = false;
      });
    }
  }

  async markAsRead(id: string) {
    try {
      await messageService.markAsRead(id);
      const currentUserId = userStore.currentUser?.id;
      runInAction(() => {
        const message = this.messages.find(m => m.id === id);
        if (message) {
          if (!message.readByUsers) {
            message.readByUsers = [];
          }
          if (!message.readByUsers.includes(currentUserId || '')) {
            message.readByUsers.push(currentUserId || '');
          }
          message.isRead = true;
        }
        if (this.currentMessage?.id === id) {
          if (!this.currentMessage.readByUsers) {
            this.currentMessage.readByUsers = [];
          }
          if (!this.currentMessage.readByUsers.includes(currentUserId || '')) {
            this.currentMessage.readByUsers.push(currentUserId || '');
          }
          this.currentMessage.isRead = true;
        }
      });
    } catch (error: any) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  }

  async loadMessage(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const message = await messageService.getById(id);
      runInAction(() => {
        this.currentMessage = new MessageModel(message);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to load message';
        this.isLoading = false;
      });
    }
  }

  async createMessage(data: Partial<IMessage>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const message = await messageService.create(data);
      runInAction(() => {
        this.messages.push(new MessageModel(message));
        this.isLoading = false;
      });
      return message;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to create message';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateMessage(id: string, data: Partial<IMessage>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const message = await messageService.update(id, data);
      runInAction(() => {
        const index = this.messages.findIndex(m => m.id === id);
        if (index !== -1) {
          this.messages[index] = new MessageModel(message);
        }
        if (this.currentMessage?.id === id) {
          this.currentMessage = new MessageModel(message);
        }
        this.isLoading = false;
      });
      return message;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to update message';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteMessage(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await messageService.delete(id);
      runInAction(() => {
        this.messages = this.messages.filter(m => m.id !== id);
        if (this.currentMessage?.id === id) {
          this.currentMessage = null;
        }
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message || 'Failed to delete message';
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

export const messageStore = new MessageStore();

