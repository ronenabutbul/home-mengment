import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';

@Entity<Budget>('budget')
export class Budget extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.number({ validate: Validators.required })
  year = new Date().getFullYear();

  @Fields.string({ validate: Validators.required })
  category = '';

  @Fields.number({ validate: Validators.required })
  plannedAmount = 0;

  @Fields.number()
  actualAmount = 0;

  @Fields.string({ allowNull: true })
  notes?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Budget, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}











