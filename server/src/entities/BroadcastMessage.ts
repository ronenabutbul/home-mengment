import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { isAdmin, isCommitteeMember, isOwner, getUserCommitteeId } from '../utils/authorization';

@Entity<BroadcastMessage>('broadcast_messages', {
  allowApiRead: (message, c) => {
    if (isAdmin()) return true;
    
    if (!message) return true; // Allow getAll, apiPrefilter will filter
    
    // Committee members can read all broadcast messages in their committee
    if (isCommitteeMember()) {
      const userCommitteeId = getUserCommitteeId();
      return message.committeeId === userCommitteeId;
    }
    
    // Owners can read broadcast messages from their committee
    if (isOwner()) {
      const userCommitteeId = getUserCommitteeId();
      return message.committeeId === userCommitteeId;
    }
    
    return false;
  },
  allowApiInsert: () => isCommitteeMember() || isAdmin(),
  allowApiUpdate: () => isCommitteeMember() || isAdmin(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userCommitteeId = getUserCommitteeId();
    
    if (isAdmin() || !userCommitteeId) {
      return {};
    }
    
    // Filter by committeeId for both committee members and owners
    return { committeeId: userCommitteeId } as any;
  }
})
export class BroadcastMessage extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string({ validate: Validators.required })
  content = '';

  @Fields.boolean()
  isUrgent = false;

  @Fields.object({ allowNull: true, dbName: 'read_by_owners' })
  readByOwners?: string[]; // Array of owner IDs who read this message

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<BroadcastMessage, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}







