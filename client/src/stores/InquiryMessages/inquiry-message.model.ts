import { makeObservable, observable } from 'mobx';
import { IInquiryMessage, SenderType } from './inquiry-message.interface';

export class InquiryMessageModel implements IInquiryMessage {
  id: string;
  inquiryId: string;
  senderId: string;
  senderType: SenderType;
  content: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
  sender?: {
    id: string;
    email?: string;
  };

  constructor(data: IInquiryMessage) {
    this.id = data.id;
    this.inquiryId = data.inquiryId;
    this.senderId = data.senderId;
    this.senderType = data.senderType;
    this.content = data.content;
    this.isRead = data.isRead;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.updatedAt = typeof data.updatedAt === 'string' ? new Date(data.updatedAt) : data.updatedAt;
    this.sender = data.sender;

    makeObservable(this, {
      id: observable,
      inquiryId: observable,
      senderId: observable,
      senderType: observable,
      content: observable,
      isRead: observable,
      createdAt: observable,
      updatedAt: observable,
      sender: observable,
    });
  }
}









