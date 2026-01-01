import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';

@Entity<Document>('documents')
export class Document extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.string({ allowNull: true })
  type?: string;

  @Fields.string({ validate: Validators.required })
  filePath = '';

  @Fields.date()
  uploadDate = new Date();

  @Fields.string({ allowNull: true })
  category?: string;

  @Fields.object({ allowNull: true })
  tags?: string[];

  @Fields.string({ allowNull: true })
  relatedEntityType?: string;

  @Fields.uuid({ allowNull: true })
  relatedEntityId?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<Document, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}











