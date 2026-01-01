export interface IPayment {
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
}











