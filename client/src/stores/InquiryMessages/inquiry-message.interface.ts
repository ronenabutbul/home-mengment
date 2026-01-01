export enum SenderType {
  Owner = 'owner',
  Committee = 'committee'
}

export interface IInquiryMessage {
  id: string;
  inquiryId: string;
  senderId: string;
  senderType: SenderType;
  content: string;
  isRead: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  sender?: {
    id: string;
    email?: string;
  };
}









