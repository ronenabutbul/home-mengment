import { IExpense } from './expense.interface';

export class ExpenseModel implements IExpense {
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

  constructor(data: IExpense) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.amount = data.amount;
    this.date = new Date(data.date);
    this.description = data.description;
    this.category = data.category;
    this.contractorId = data.contractorId;
    this.documentPath = data.documentPath;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}











