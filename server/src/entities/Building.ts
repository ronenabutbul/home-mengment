import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter, remult } from 'remult';
import { Committee } from './Committee';
import { Apartment } from './Apartment';
import { isCommitteeMember, isAdmin, belongsToCommittee, getUserCommitteeId } from '../utils/authorization';

@Entity<Building>('buildings', {
  allowApiRead: (building, c) => {
    if (isAdmin()) return true;
    if (!isCommitteeMember()) return false;
    // For getAll requests, apiPrefilter will handle filtering
    // For getById requests, check if building belongs to user's committee
    if (building && building.committeeId) {
      return belongsToCommittee(building.committeeId);
    }
    return true;
  },
  allowApiInsert: () => isCommitteeMember() || isAdmin(),
  allowApiUpdate: (building, c) => {
    if (isAdmin()) return true;
    if (!isCommitteeMember()) return false;
    return belongsToCommittee(building.committeeId);
  },
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    // Filter buildings by user's committeeId (unless admin)
    const userCommitteeId = getUserCommitteeId();
    console.log('Building apiPrefilter - userCommitteeId:', userCommitteeId, 'isAdmin:', isAdmin(), 'remult.user:', JSON.stringify(remult.user, null, 2));
    if (isAdmin() || !userCommitteeId) {
      console.log('Building apiPrefilter - returning empty filter (admin or no committeeId)');
      return {}; // No filter for admin or users without committee
    }
    const filter = { committeeId: userCommitteeId } as EntityFilter<Building>;
    console.log('Building apiPrefilter - returning filter:', JSON.stringify(filter, null, 2));
    return filter;
  }
})
export class Building extends IdEntity {
  @Fields.uuid()
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.string({ validate: Validators.required })
  address = '';

  @Fields.number({ allowNull: true })
  floors?: number;

  @Fields.number({ allowNull: true })
  apartmentsCount?: number;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Building, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toMany<Building, Apartment>(() => Apartment, 'buildingId')
  apartments?: Apartment[];
}

