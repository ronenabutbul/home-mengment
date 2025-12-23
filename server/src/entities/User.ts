import { Entity, Fields, Relations, IdEntity, Allow } from 'remult';
import { Owner } from './Owner';
import { Committee } from './Committee';
import { isAdmin } from '../utils/authorization';

export enum UserRole {
  SuperAdmin = 'SuperAdmin',
  CommitteeMember = 'CommitteeMember',
  Treasurer = 'Treasurer',
  Owner = 'Owner'
}

@Entity<User>('users', {
  allowApiRead: () => isAdmin(),
  allowApiInsert: (user, c) => {
    // Allow insert only through auth service (no user context means it's from service)
    return !c.user || isAdmin();
  },
  allowApiUpdate: () => isAdmin(),
  allowApiDelete: () => isAdmin()
})
export class User extends IdEntity {
  @Fields.string()
  email = '';

  @Fields.string({ includeInApi: false, dbName: 'password_hash' })
  passwordHash = '';

  @Fields.string()
  role: UserRole = UserRole.Owner;

  @Fields.uuid({ allowNull: true, dbName: 'owner_id' })
  ownerId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'committee_id' })
  committeeId?: string;

  @Fields.string()
  language = 'he';

  @Fields.boolean({ dbName: 'is_active' })
  isActive = true;

  @Fields.createdAt({ dbName: 'created_at' })
  createdAt = new Date();

  @Fields.updatedAt({ dbName: 'updated_at' })
  updatedAt = new Date();

  @Relations.toOne<User, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<User, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}

