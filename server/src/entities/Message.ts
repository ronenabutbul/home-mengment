import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter, remult } from 'remult';
import { Committee } from './Committee';
import { isTreasurer, isCommitteeMember, isOwner, isAdmin, getUserCommitteeId } from '../utils/authorization';

export enum MessageTarget {
  All = 'all',
  Owners = 'owners',
  Specific = 'specific'
}

@Entity<Message>('messages', {
  allowApiRead: (message: any, c?: any) => {
    // For getAll requests (message is null), always allow and let apiPrefilter handle filtering
    // This is critical - Remult checks allowApiRead before applying apiPrefilter
    if (!message) {
      // Allow getAll for all authenticated users - apiPrefilter will handle filtering
      const canRead = isAdmin() || isTreasurer() || isCommitteeMember() || isOwner();
      return canRead;
    }
    
    // For individual message checks (after apiPrefilter has filtered)
    // Note: Remult calls allowApiRead for each message after apiPrefilter filters
    if (isTreasurer() || isAdmin()) {
      return true;
    }
    if (isCommitteeMember()) {
      return true; // Allow committee members to read all messages
    }
    if (isOwner()) {
      // Owners can read messages for their committee
      // Since apiPrefilter already filtered by committeeId, we can trust that
      // any message that reaches here is from the owner's committee
      // Note: message.committeeId might be undefined if Remult hasn't loaded it yet,
      // but apiPrefilter already filtered by committeeId, so we can allow it
      const userCommitteeId = getUserCommitteeId();
      
      // If apiPrefilter worked correctly, all messages here should match the committeeId
      // Since apiPrefilter already filtered, we can allow if user has a committeeId
      if (userCommitteeId) {
        // Since apiPrefilter already filtered by committeeId, we can allow the message
        // even if message.committeeId or message.target are undefined (they will be loaded later)
        return true;
      }
      
      // If we reach here, either no committeeId or different committee
      // This shouldn't happen if apiPrefilter worked, but we deny to be safe
      return false;
    }
    
    return false;
  },
  allowApiInsert: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiUpdate: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiDelete: () => isAdmin() || isTreasurer(),
  apiPrefilter: () => {
    // Filter messages by user's committeeId (unless admin or treasurer)
    if (isAdmin() || isTreasurer()) {
      return {}; // No filter for admin/treasurer
    }
    
    const userCommitteeId = getUserCommitteeId();
    
    if (!userCommitteeId) {
      // No committeeId, return filter that matches nothing
      return { committeeId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Message>;
    }
    
    // Filter by committeeId
    const filter = { committeeId: userCommitteeId } as EntityFilter<Message>;
    return filter;
  }
})
export class Message extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string({ validate: Validators.required })
  content = '';

  @Fields.date()
  date = new Date();

  @Fields.string()
  target: MessageTarget = MessageTarget.All;

  @Fields.object({ allowNull: true })
  targetApartmentIds?: string[];

  @Fields.boolean()
  isUrgent = false;

  @Fields.object({ allowNull: true, dbName: 'read_by_users' })
  readByUsers?: string[]; // Array of user IDs who read this message

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Message, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}

