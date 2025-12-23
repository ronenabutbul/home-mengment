import { IMessage } from './message.interface';
import { userStore } from '../Users/user.store';

export class MessageModel implements IMessage {
  id: string;
  committeeId: string;
  title: string;
  content: string;
  date: Date;
  target: string;
  targetApartmentIds?: string[];
  isUrgent: boolean;
  readByUsers?: string[];
  isRead?: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IMessage) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.title = data.title;
    this.content = data.content;
    this.date = new Date(data.date);
    this.target = data.target;
    this.targetApartmentIds = data.targetApartmentIds;
    this.isUrgent = data.isUrgent;
    this.readByUsers = data.readByUsers || [];
    // Compute isRead based on current user
    this.isRead = data.isRead !== undefined 
      ? data.isRead 
      : (data.readByUsers || []).includes(userStore.currentUser?.id || '');
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}


