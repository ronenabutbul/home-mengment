export interface IBroadcastMessage {
  id: string;
  committeeId: string;
  title: string;
  content: string;
  isUrgent: boolean;
  readByOwners?: string[];
  createdAt: Date | string;
  updatedAt: Date | string;
  isRead?: boolean; // For owner view
  viewersCount?: number; // For committee view
}







