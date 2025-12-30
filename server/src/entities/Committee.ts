import { Entity, Fields, Relations, IdEntity, Allow, EntityFilter } from 'remult';
import { Building } from './Building';
import { User } from './User';
import { isCommitteeMember, isAdmin, belongsToCommittee, getUserCommitteeId, isAuthenticated } from '../utils/authorization';

export enum VATReportingPeriod {
  Monthly = 'monthly',
  BiMonthly = 'bi_monthly',
  Quarterly = 'quarterly'
}


@Entity<Committee>('committees', {
  allowApiRead: (committee, c) => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    // For getAll requests (committee is undefined), apiPrefilter will handle filtering
    if (!committee) {
      return true;
    }
    // For getById requests, check if user belongs to the committee
    if (committee && committee.id) {
      return belongsToCommittee(committee.id);
    }
    return true;
  },
  allowApiInsert: () => isAdmin(),
  allowApiUpdate: (committee, c) => {
    if (isAdmin()) return true;
    if (!isAuthenticated()) return false;
    // For update, check if user belongs to the committee
    if (committee && committee.id) {
      return belongsToCommittee(committee.id);
    }
    return true;
  },
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    // Filter committees by user's committeeId (unless admin)
    const userCommitteeId = getUserCommitteeId();
    console.log('Committee apiPrefilter - userCommitteeId:', userCommitteeId, 'isAdmin:', isAdmin());
    if (isAdmin() || !userCommitteeId) {
      console.log('Committee apiPrefilter - returning empty filter (admin or no committeeId)');
      return {}; // No filter for admin or users without committee
    }
    const filter = { id: userCommitteeId } as EntityFilter<Committee>;
    console.log('Committee apiPrefilter - returning filter:', JSON.stringify(filter, null, 2));
    return filter;
  }
})
export class Committee extends IdEntity {
  @Fields.string()
  name = '';

  @Fields.string({ allowNull: true })
  address?: string;

  @Fields.string({ allowNull: true })
  contactName?: string;

  @Fields.string({ allowNull: true })
  contactPhone?: string;

  @Fields.string({ allowNull: true })
  contactEmail?: string;

  @Fields.string({ allowNull: true })
  bankName?: string;

  @Fields.string({ allowNull: true })
  bankAccountNumber?: string;

  @Fields.string({ allowNull: true })
  bankBranch?: string;

  @Fields.string({ allowNull: true, dbName: 'invite_code' })
  inviteCode?: string;

  @Fields.uuid({ validate: (c) => !!c.adminId, dbName: 'admin_id' })
  adminId = '';

  @Fields.string({ allowNull: true, dbName: 'tax_id' })
  taxId?: string;

  @Fields.number({ allowNull: true, dbName: 'retroactive_months' })
  retroactiveMonths?: number;

  @Fields.boolean({ dbName: 'is_active', defaultValue: true })
  isActive = true;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Committee, User>(() => User, 'adminId')
  admin?: User;

  @Relations.toMany<Committee, Building>(() => Building, 'committeeId')
  buildings?: Building[];
}

