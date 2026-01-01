import { IPayment } from './payment.interface';

export class PaymentModel implements IPayment {
  id: string;
  receiptId?: string;
  apartmentId: string;
  amount: number;
  date: Date;
  dueDate?: Date;
  method?: string;
  status: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IPayment) {
    this.id = data.id;
    this.receiptId = data.receiptId;
    this.apartmentId = data.apartmentId;
    this.amount = data.amount;
    this.date = new Date(data.date);
    this.dueDate = data.dueDate ? new Date(data.dueDate) : undefined;
    this.method = data.method;
    this.status = data.status;
    this.transactionId = data.transactionId;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}











