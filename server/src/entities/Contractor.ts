import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';

@Entity<Contractor>('contractors')
export class Contractor extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.object({ allowNull: true })
  contactInfo?: any;

  @Fields.string({ allowNull: true })
  category?: string;

  @Fields.number({ allowNull: true, validate: (c) => !c.rating || (c.rating >= 1 && c.rating <= 5) })
  rating?: number;

  @Fields.string({ allowNull: true })
  notes?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Contractor, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}











