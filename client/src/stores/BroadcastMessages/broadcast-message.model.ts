import { makeObservable, observable } from 'mobx';
import { IBroadcastMessage } from './broadcast-message.interface';

export class BroadcastMessageModel implements IBroadcastMessage {
  id: string;
  committeeId: string;
  title: string;
  content: string;
  isUrgent: boolean;
  readByOwners?: string[];
  createdAt: Date;
  updatedAt: Date;
  isRead?: boolean;
  viewersCount?: number;

  constructor(data: IBroadcastMessage) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.title = data.title;
    this.content = data.content;
    this.isUrgent = data.isUrgent;
    this.readByOwners = data.readByOwners;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.updatedAt = typeof data.updatedAt === 'string' ? new Date(data.updatedAt) : data.updatedAt;
    this.isRead = data.isRead;
    this.viewersCount = data.viewersCount;

    makeObservable(this, {
      id: observable,
      committeeId: observable,
      title: observable,
      content: observable,
      isUrgent: observable,
      readByOwners: observable,
      createdAt: observable,
      updatedAt: observable,
      isRead: observable,
      viewersCount: observable,
    });
  }
}







