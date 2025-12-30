export interface IAllocationNumber {
  id: string;
  businessId: string;
  invoiceId?: string;
  allocationNumber: string;
  issueDate: Date;
  expiryDate?: Date;
  status: 'active' | 'used' | 'expired' | 'cancelled';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  invoice?: {
    id: string;
    number: number;
    date: Date;
    totalAmount: number;
  };
}
