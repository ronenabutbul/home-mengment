import { ICommittee } from './committee.interface';

export class CommitteeModel implements ICommittee {
  id: string;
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

  constructor(data: ICommittee) {
    this.id = data.id;
    this.name = data.name;
    this.address = data.address;
    this.contactName = data.contactName;
    this.contactPhone = data.contactPhone;
    this.contactEmail = data.contactEmail;
    this.bankName = data.bankName;
    this.bankAccountNumber = data.bankAccountNumber;
    this.bankBranch = data.bankBranch;
    this.inviteCode = data.inviteCode;
    this.taxId = data.taxId;
    this.retroactiveMonths = data.retroactiveMonths;
    this.isActive = data.isActive;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}

