import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { Contractor } from './Contractor';

@Entity<Expense>('expenses')
export class Expense extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.number({ validate: Validators.required, validate: (e) => e.amount > 0 })
  amount = 0;

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string({ allowNull: true })
  category?: string;

  @Fields.uuid({ allowNull: true })
  contractorId?: string;

  @Fields.string({ allowNull: true })
  documentPath?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Expense, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toOne<Expense, Contractor>(() => Contractor, 'contractorId')
  contractor?: Contractor;
}








