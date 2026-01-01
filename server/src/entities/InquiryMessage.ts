import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { remult } from 'remult';
import { OwnerInquiry } from './OwnerInquiry';
import { User } from './User';
import { isCommitteeMember, isAdmin, isOwner, getUserCommitteeId } from '../utils/authorization';

export enum SenderType {
  Owner = 'owner',
  Committee = 'committee'
}

@Entity<InquiryMessage>('inquiry_messages', {
  allowApiRead: async (message, c) => {
    if (isAdmin()) return true;
    
    if (!message) return true; // Allow getAll, apiPrefilter will filter
    
    // Load the inquiry to check permissions
    const inquiryRepo = remult.repo(OwnerInquiry);
    const inquiry = await inquiryRepo.findId(message.inquiryId);
    
    if (!inquiry) return false;
    
    // Owners can read messages for their own inquiries
    if (isOwner()) {
      const userOwnerId = (c.user as any)?.ownerId;
      return inquiry.ownerId === userOwnerId;
    }
    
    // Committee members can read messages for inquiries in their committee
    if (isCommitteeMember()) {
      const userCommitteeId = getUserCommitteeId();
      return inquiry.committeeId === userCommitteeId;
    }
    
    return false;
  },
  allowApiInsert: async (message, c) => {
    if (!message) return false;
    
    // Load the inquiry to check permissions
    const inquiryRepo = remult.repo(OwnerInquiry);
    const inquiry = await inquiryRepo.findId(message.inquiryId);
    
    if (!inquiry) return false;
    
    const userId = (c.user as any)?.id;
    const userOwnerId = (c.user as any)?.ownerId;
    const userCommitteeId = (c.user as any)?.committeeId;
    
    // Owner can send messages to their own inquiries
    if (isOwner() && inquiry.ownerId === userOwnerId) {
      return message.senderId === userId && message.senderType === SenderType.Owner;
    }
    
    // Committee members can send messages to inquiries in their committee
    if (isCommitteeMember() && inquiry.committeeId === userCommitteeId) {
      return message.senderId === userId && message.senderType === SenderType.Committee;
    }
    
    return false;
  },
  allowApiUpdate: (message, c) => {
    // Only allow updating isRead status
    // Owners can mark messages as read for their inquiries
    // Committee can mark messages as read for their committee inquiries
    if (!message) return false;
    // We'll handle this in the route with proper authorization
    return false; // Use custom route instead
  },
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    // Filter will be handled in routes for better control
    return {};
  }
})
export class InquiryMessage extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  inquiryId = '';

  @Fields.uuid({ validate: Validators.required })
  senderId = '';

  @Fields.string({ validate: Validators.required })
  senderType: SenderType = SenderType.Owner;

  @Fields.string({ validate: Validators.required })
  content = '';

  @Fields.boolean()
  isRead = false;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<InquiryMessage, OwnerInquiry>(() => OwnerInquiry, 'inquiryId')
  inquiry?: OwnerInquiry;

  @Relations.toOne<InquiryMessage, User>(() => User, 'senderId')
  sender?: User;
}









