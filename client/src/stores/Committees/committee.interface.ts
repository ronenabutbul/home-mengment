export interface ICommittee {
  id: string;
  adminId: string;
  name: string;
  address?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
  inviteCode?: string;
  taxId?: string;
  retroactiveMonths?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

