export interface IExpense {
  id: string;
  committeeId: string;
  amount: number;
  date: Date;
  description?: string;
  category?: string;
  contractorId?: string;
  documentPath?: string;
  createdAt: Date;
  updatedAt: Date;
}











