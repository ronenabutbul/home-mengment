import { IBusiness } from './business.interface';

export class BusinessModel implements IBusiness {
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

  constructor(data: IBusiness) {
    this.id = data.id;
    this.adminId = data.adminId;
    this.type = data.type;
    this.name = data.name;
    this.taxId = data.taxId;
    this.businessIdentifier = data.businessIdentifier;
    this.businessAddress = data.businessAddress;
    this.vatRate = data.vatRate;
    this.vatReportingPeriod = data.vatReportingPeriod;
    this.contactName = data.contactName;
    this.contactPhone = data.contactPhone;
    this.contactEmail = data.contactEmail;
    this.bankName = data.bankName;
    this.bankAccountNumber = data.bankAccountNumber;
    this.bankBranch = data.bankBranch;
    this.isActive = data.isActive;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}



