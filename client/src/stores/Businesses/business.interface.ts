export interface IBusiness {
  id: string;
  adminId: string;
  type: 'authorized_dealer' | 'exempt_dealer';
  name: string;
  taxId?: string;
  businessIdentifier?: string;
  businessAddress?: string;
  vatRate?: number;
  vatReportingPeriod?: 'monthly' | 'bi_monthly' | 'quarterly';
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}



