import { remult } from 'remult';
import { AllocationNumber, AllocationStatus } from '../entities/AllocationNumber';
import { Invoice } from '../entities/Invoice';
import { pool } from '../remult.config';

const ALLOCATION_THRESHOLD = 20000; // 20,000 NIS

export class AllocationNumberService {
  private allocationRepo = remult.repo(AllocationNumber);

  /**
   * Check if invoice requires allocation number
   */
  requiresAllocation(totalAmount: number): boolean {
    return totalAmount >= ALLOCATION_THRESHOLD;
  }

  /**
   * Get available allocation number for invoice
   */
  async getAvailableAllocationNumber(
    businessId: string,
    invoiceId?: string
  ): Promise<AllocationNumber | null> {
    const available = await this.allocationRepo.findFirst({
      businessId: businessId,
      status: AllocationStatus.Active,
      $or: [
        { invoiceId: null },
        { invoiceId: invoiceId }
      ],
      expiryDate: { $gte: new Date() }
    });

    return available || null;
  }

  /**
   * Assign allocation number to invoice
   */
  async assignAllocationNumber(
    invoiceId: string,
    allocationNumberId: string
  ): Promise<void> {
    const allocation = await this.allocationRepo.findId(allocationNumberId);
    
    if (!allocation) {
      throw new Error('Allocation number not found');
    }

    if (allocation.status !== AllocationStatus.Active) {
      throw new Error('Allocation number is not active');
    }

    if (allocation.invoiceId && allocation.invoiceId !== invoiceId) {
      throw new Error('Allocation number already assigned to another invoice');
    }

    // Update allocation
    await this.allocationRepo.update(allocation, {
      invoiceId: invoiceId,
      status: AllocationStatus.Used
    });

    // Update invoice
    const invoiceRepo = remult.repo(Invoice);
    await invoiceRepo.update(invoiceId, {
      allocationNumber: allocation.allocationNumber,
      requiresAllocation: true
    });
  }

  /**
   * Create new allocation number
   */
  async createAllocationNumber(data: {
    businessId: string;
    allocationNumber: string;
    issueDate: Date;
    expiryDate?: Date;
    notes?: string;
  }): Promise<AllocationNumber> {
    // Check if number already exists
    const existing = await this.allocationRepo.findFirst({
      allocationNumber: data.allocationNumber
    });

    if (existing) {
      throw new Error('Allocation number already exists');
    }

    return await this.allocationRepo.insert({
      businessId: data.businessId,
      allocationNumber: data.allocationNumber,
      issueDate: data.issueDate,
      expiryDate: data.expiryDate,
      status: AllocationStatus.Active,
      notes: data.notes
    });
  }

  /**
   * Validate allocation number format (if there's a standard format)
   */
  validateAllocationNumberFormat(number: string): { valid: boolean; error?: string } {
    // Add validation logic based on Tax Authority requirements
    // This might need to be updated based on actual format requirements
    if (!number || number.trim().length === 0) {
      return { valid: false, error: 'Allocation number is required' };
    }

    // Add more specific validation if needed
    return { valid: true };
  }
}

export const allocationNumberService = new AllocationNumberService();


