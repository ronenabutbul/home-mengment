import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Owner } from './Owner';
import { User } from './User';

@Entity<Notification>('notifications')
export class Notification extends IdEntity {
  @Fields.uuid({ allowNull: true })
  ownerId?: string;

  @Fields.uuid({ allowNull: true })
  userId?: string;

  @Fields.string({ validate: Validators.required })
  type = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string({ allowNull: true })
  content?: string;

  @Fields.date()
  date = new Date();

  @Fields.boolean()
  isRead = false;

  @Fields.string({ allowNull: true })
  link?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<Notification, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<Notification, User>(() => User, 'userId')
  user?: User;
}











