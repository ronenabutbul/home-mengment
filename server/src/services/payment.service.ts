import { remult } from 'remult';
import { Payment, PaymentStatus } from '../entities/Payment';
import { Receipt } from '../entities/Receipt';

export interface PaymentGatewayConfig {
  apiKey: string;
  secret: string;
  environment: 'sandbox' | 'production';
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  description: string;
  receiptId?: string;
  apartmentId: string;
  customerEmail?: string;
  customerName?: string;
}

export interface PaymentResponse {
  transactionId: string;
  status: PaymentStatus;
  paymentUrl?: string;
}

export class PaymentService {
  private config: PaymentGatewayConfig | null = null;

  /**
   * Initialize payment gateway (PayPlus/Max/Stripe)
   */
  initialize(config: PaymentGatewayConfig) {
    this.config = config;
  }

  /**
   * Process payment through gateway
   */
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    if (!this.config) {
      throw new Error('Payment gateway not initialized');
    }

    // TODO: Integrate with actual payment gateway
    // For now, simulate payment processing
    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    return {
      transactionId,
      status: PaymentStatus.Completed,
      paymentUrl: `https://payment-gateway.com/pay/${transactionId}`
    };
  }

  /**
   * Create payment record
   */
  async createPayment(data: {
    receiptId?: string;
    apartmentId: string;
    amount: number;
    date: Date;
    dueDate?: Date;
    method?: string;
  }): Promise<Payment> {
    const paymentRepo = remult.repo(Payment);
    
    const payment = await paymentRepo.insert({
      receiptId: data.receiptId,
      apartmentId: data.apartmentId,
      amount: data.amount,
      date: data.date,
      dueDate: data.dueDate,
      method: data.method || 'online',
      status: PaymentStatus.Pending
    });

    return payment;
  }

  /**
   * Update payment status
   */
  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    transactionId?: string
  ): Promise<Payment> {
    const paymentRepo = remult.repo(Payment);
    const payment = await paymentRepo.findId(paymentId);
    
    if (!payment) {
      throw new Error('Payment not found');
    }

    const updateData: Partial<Payment> = { status };
    if (transactionId) {
      updateData.transactionId = transactionId;
    }

    return await paymentRepo.update(payment, updateData);
  }

  /**
   * Complete payment and update receipt
   */
  async completePayment(paymentId: string, transactionId: string): Promise<Payment> {
    const payment = await this.updatePaymentStatus(paymentId, PaymentStatus.Completed, transactionId);
    
    // If payment is linked to a receipt, mark receipt as paid
    if (payment.receiptId) {
      const receiptRepo = remult.repo(Receipt);
      const receipt = await receiptRepo.findId(payment.receiptId);
      if (receipt) {
        // Receipt is considered paid when payment is completed
        // You might want to add a 'paid' field to Receipt entity
      }
    }

    return payment;
  }

  /**
   * Get payment by transaction ID
   */
  async getPaymentByTransactionId(transactionId: string): Promise<Payment | null> {
    const paymentRepo = remult.repo(Payment);
    return await paymentRepo.findFirst({ transactionId });
  }

  /**
   * Get overdue payments
   */
  async getOverduePayments(apartmentId?: string): Promise<Payment[]> {
    const paymentRepo = remult.repo(Payment);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const payments = await paymentRepo.find({
      where: {
        status: PaymentStatus.Pending,
        dueDate: { $lt: today },
        ...(apartmentId ? { apartmentId } : {})
      }
    });

    return payments;
  }
}

export const paymentService = new PaymentService();











