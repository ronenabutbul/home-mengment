import { businessService } from './business.service';
import { BusinessType } from '../entities/BusinessType';

export interface BusinessSetupData {
  businessName: string;
  businessAddress: string;
  taxId: string;
  businessIdentifier: string; // Unique identifier for the business
  businessType: 'authorized_dealer' | 'exempt_dealer';
  vatReportingPeriod?: string;
  vatRate?: number;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
}

export class BusinessSetupService {
  async setupBusiness(userId: string, data: BusinessSetupData): Promise<string> {
    // Validate required fields
    if (!data.businessName) {
      throw new Error('Business name is required');
    }
    if (!data.businessAddress) {
      throw new Error('Business address is required');
    }
    if (!data.taxId) {
      throw new Error('Tax ID is required');
    }
    if (!data.businessIdentifier) {
      throw new Error('Business identifier is required');
    }
    if (!data.businessType) {
      throw new Error('Business type is required');
    }
    if (data.businessType !== 'authorized_dealer' && data.businessType !== 'exempt_dealer') {
      throw new Error('Business type must be either authorized_dealer or exempt_dealer');
    }

    // Use businessService to create business
    const business = await businessService.createBusiness(userId, {
      type: data.businessType as BusinessType,
      name: data.businessName,
      taxId: data.taxId,
      businessIdentifier: data.businessIdentifier,
      businessAddress: data.businessAddress,
      vatRate: data.vatRate,
      vatReportingPeriod: data.vatReportingPeriod as any,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      bankName: data.bankName,
      bankAccountNumber: data.bankAccountNumber,
      bankBranch: data.bankBranch
    });

    return business.id;
  }
}

export const businessSetupService = new BusinessSetupService();

