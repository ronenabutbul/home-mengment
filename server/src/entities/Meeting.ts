import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';

@Entity<Meeting>('meetings')
export class Meeting extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.date({ validate: Validators.required })
  date = new Date();

  @Fields.string({ allowNull: true })
  location?: string;

  @Fields.string({ allowNull: true })
  agenda?: string;

  @Fields.string({ allowNull: true })
  minutes?: string;

  @Fields.object({ allowNull: true })
  attendees?: string[];

  @Fields.string({ allowNull: true })
  decisions?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Meeting, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}











