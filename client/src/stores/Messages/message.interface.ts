export interface IMessage {
  id: string;
  committeeId: string;
  title: string;
  content: string;
  date: Date;
  target: string;
  targetApartmentIds?: string[];
  isUrgent: boolean;
  readByUsers?: string[];
  isRead?: boolean; // Computed field - true if current user read this message
  createdAt: Date;
  updatedAt: Date;
}


