import { IAllocationNumber } from './allocation-number.interface';

export class AllocationNumberModel implements IAllocationNumber {
  id: string = '';
  businessId: string = '';
  invoiceId?: string;
  allocationNumber: string = '';
  issueDate: Date = new Date();
  expiryDate?: Date;
  status: 'active' | 'used' | 'expired' | 'cancelled' = 'active';
  notes?: string;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  invoice?: {
    id: string;
    number: number;
    date: Date;
    totalAmount: number;
  };

  constructor(data?: Partial<IAllocationNumber>) {
    if (data) {
      Object.assign(this, data);
      if (data.issueDate) this.issueDate = new Date(data.issueDate);
      if (data.expiryDate) this.expiryDate = new Date(data.expiryDate);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
    }
  }
}



