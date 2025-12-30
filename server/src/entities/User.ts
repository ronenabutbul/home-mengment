import { Entity, Fields, Relations, IdEntity, Allow } from 'remult';
import { Owner } from './Owner';
import { Committee } from './Committee';
import { Business } from './Business';
import { isAdmin } from '../utils/authorization';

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

  @Fields.uuid({ allowNull: true, dbName: 'owner_id' })
  ownerId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'current_business_id' })
  currentBusinessId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'current_committee_id' })
  currentCommitteeId?: string;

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

  @Relations.toOne<User, Business>(() => Business, 'currentBusinessId')
  currentBusiness?: Business;

  @Relations.toOne<User, Committee>(() => Committee, 'currentCommitteeId')
  currentCommittee?: Committee;
}

