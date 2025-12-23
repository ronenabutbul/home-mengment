import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { remult } from 'remult';
import { Owner } from './Owner';
import { Apartment } from './Apartment';
import { Building } from './Building';
import { Committee } from './Committee';
import { isCommitteeMember, isAdmin, isOwner, getUserCommitteeId } from '../utils/authorization';

export enum InquirySubject {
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

export enum InquiryStatus {
  Open = 'open',
  InProgress = 'in_progress',
  Closed = 'closed'
}

@Entity<OwnerInquiry>('owner_inquiries', {
  allowApiRead: async (inquiry, c) => {
    if (isAdmin()) return true;
    
    // Owners can read only their own inquiries
    if (isOwner()) {
      if (!inquiry) return true; // Allow getAll, apiPrefilter will filter
      const userOwnerId = (c.user as any)?.ownerId;
      return inquiry.ownerId === userOwnerId;
    }
    
    // Committee members can read all inquiries in their committee
    if (isCommitteeMember()) {
      if (!inquiry) return true; // Allow getAll, apiPrefilter will filter
      const userCommitteeId = getUserCommitteeId();
      return inquiry.committeeId === userCommitteeId;
    }
    
    return false;
  },
  allowApiInsert: (inquiry, c) => {
    // Only owners can create inquiries
    if (!isOwner()) return false;
    // Verify that the ownerId matches the current user's ownerId
    const userOwnerId = (c.user as any)?.ownerId;
    return inquiry.ownerId === userOwnerId;
  },
  allowApiUpdate: (inquiry, c) => {
    // Only committee members can update inquiries (to add response and change status)
    if (!isCommitteeMember()) return false;
    // Verify that the inquiry belongs to the user's committee
    const userCommitteeId = getUserCommitteeId();
    return inquiry.committeeId === userCommitteeId;
  },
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
export class OwnerInquiry extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.uuid({ validate: Validators.required })
  ownerId = '';

  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.uuid({ validate: Validators.required })
  buildingId = '';

  @Fields.string({ validate: Validators.required })
  subject: InquirySubject = InquirySubject.Other;

  @Fields.string({ allowNull: true })
  customSubject?: string;

  @Fields.string({ validate: Validators.required })
  content = '';

  @Fields.string()
  status: InquiryStatus = InquiryStatus.Open;

  @Fields.string({ allowNull: true })
  response?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<OwnerInquiry, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<OwnerInquiry, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;

  @Relations.toOne<OwnerInquiry, Building>(() => Building, 'buildingId')
  building?: Building;

  @Relations.toOne<OwnerInquiry, Committee>(() => Committee, 'committeeId')
  committee?: Committee;
}

