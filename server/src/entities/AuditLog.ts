import { Entity, Fields, Relations, IdEntity } from 'remult';
import { User } from './User';

@Entity<AuditLog>('audit_log', {
  allowApiCrud: false
})
export class AuditLog extends IdEntity {
  @Fields.uuid({ allowNull: true })
  userId?: string;

  @Fields.string()
  action = '';

  @Fields.string({ allowNull: true })
  entityType?: string;

  @Fields.uuid({ allowNull: true })
  entityId?: string;

  @Fields.object({ allowNull: true })
  changes?: any;

  @Fields.string({ allowNull: true })
  ipAddress?: string;

  @Fields.string({ allowNull: true })
  userAgent?: string;

  @Fields.date()
  timestamp = new Date();

  @Relations.toOne<AuditLog, User>(() => User, 'userId')
  user?: User;
}











