import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { Owner } from './Owner';
import { Apartment } from './Apartment';
import { Building } from './Building';
import { isAdmin, isCommitteeMember, isOwner, getUserCommitteeId } from '../utils/authorization';

export enum CommitteeInquirySubject {
  Maintenance = 'maintenance',
  Cleaning = 'cleaning',
  Safety = 'safety',
  Neighbors = 'neighbors',
  Payments = 'payments',
  Parking = 'parking',
  Elevator = 'elevator',
  Utilities = 'utilities',
  Gardening = 'gardening',
  Security = 'security',
  Other = 'other'
}

@Entity<CommitteeInquiry>('committee_inquiries', {
  allowApiRead: async (inquiry, c) => {
    if (isAdmin()) return true;
    
    if (!inquiry) return true; // Allow getAll, apiPrefilter will filter
    
    // Owners can read only their own inquiries
    if (isOwner()) {
      const userOwnerId = (c.user as any)?.ownerId;
      return inquiry.ownerId === userOwnerId;
    }
    
    // Committee members can read all inquiries in their committee
    if (isCommitteeMember()) {
      const userCommitteeId = getUserCommitteeId();
      return inquiry.committeeId === userCommitteeId;
    }
    
    return false;
  },
  allowApiInsert: () => isCommitteeMember() || isAdmin(),
  allowApiUpdate: () => isCommitteeMember() || isAdmin(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    const userCommitteeId = getUserCommitteeId();
    
    // Admin can see all
    if (isAdmin() || !userCommitteeId) {
      return {};
    }
    
    // For owners, filter by ownerId
    if (isOwner()) {
      const userOwnerId = (remult.user as any)?.ownerId;
      if (!userOwnerId) {
        // No ownerId, return filter that matches nothing
        return { id: '00000000-0000-0000-0000-000000000000' } as any;
      }
      return { ownerId: userOwnerId } as any;
    }
    
    // For committee members, filter by committeeId
    if (isCommitteeMember()) {
      return { committeeId: userCommitteeId } as any;
    }
    
    return {};
  }
})
export class CommitteeInquiry extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.uuid({ validate: Validators.required })
  ownerId = '';

  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.uuid({ validate: Validators.required })
  buildingId = '';

  @Fields.string({ validate: Validators.required })
  subject: CommitteeInquirySubject = CommitteeInquirySubject.Other;

  @Fields.string({ validate: Validators.required })
  content = '';

  @Fields.boolean()
  isRead = false;

  @Fields.date({ allowNull: true })
  lastViewedByOwner?: Date;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<CommitteeInquiry, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toOne<CommitteeInquiry, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<CommitteeInquiry, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;

  @Relations.toOne<CommitteeInquiry, Building>(() => Building, 'buildingId')
  building?: Building;
}







