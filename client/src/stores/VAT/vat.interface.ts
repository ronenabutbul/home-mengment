export interface IVATReturn {
  id: string;
  businessId: string;
  periodType: 'monthly' | 'bi_monthly' | 'quarterly';
  periodMonth?: number;
  periodYear: number;
  periodQuarter?: number;
  startDate: Date;
  endDate: Date;
  totalSales: number;
  totalVatCollected: number;
  totalPurchases: number;
  totalVatPaid: number;
  vatOwed: number;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  submittedDate?: Date;
  taxAuthorityReference?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}


