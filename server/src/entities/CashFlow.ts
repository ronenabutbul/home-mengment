import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { Receipt } from './Receipt';
import { Expense } from './Expense';

export enum CashFlowType {
  Income = 'income',
  Expense = 'expense'
}

@Entity<CashFlow>('cash_flow')
export class CashFlow extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.string()
  type: CashFlowType = CashFlowType.Income;

  @Fields.number({ validate: Validators.required })
  amount = 0;

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string({ allowNull: true })
  category?: string;

  @Fields.uuid({ allowNull: true })
  relatedReceiptId?: string;

  @Fields.uuid({ allowNull: true })
  relatedExpenseId?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<CashFlow, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toOne<CashFlow, Receipt>(() => Receipt, 'relatedReceiptId')
  relatedReceipt?: Receipt;

  @Relations.toOne<CashFlow, Expense>(() => Expense, 'relatedExpenseId')
  relatedExpense?: Expense;
}








