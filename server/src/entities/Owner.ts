import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Apartment } from './Apartment';
import { Building } from './Building';
import { isCommitteeMember, isAdmin, isOwner, getUserCommitteeId } from '../utils/authorization';
import { remult } from 'remult';

@Entity<Owner>('owners', {
  allowApiRead: async (owner, c) => {
    if (isAdmin()) return true;
    if (isOwner() && owner.id === c.user?.id) return true;
    if (!isCommitteeMember()) return false;
    // For getAll requests, we need to check if owner has any apartment in user's committee
    // Load owner's apartments and check their buildings
    if (owner && owner.apartments && owner.apartments.length > 0) {
      const userCommitteeId = getUserCommitteeId();
      if (!userCommitteeId) return false;
      const buildingRepo = remult.repo(Building);
      for (const apartment of owner.apartments) {
        if (apartment.buildingId) {
          const building = await buildingRepo.findId(apartment.buildingId);
          if (building && building.committeeId === userCommitteeId) {
            return true;
          }
        }
      }
      return false;
    }
    // If no apartments loaded, allow (apiPrefilter will handle filtering if possible)
    return true;
  },
  allowApiInsert: () => isCommitteeMember() || isAdmin(),
  allowApiUpdate: () => isCommitteeMember() || isAdmin(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    // Filter owners by user's committeeId through apartment->building relation (unless admin)
    const userCommitteeId = getUserCommitteeId();
    console.log('Owner apiPrefilter - userCommitteeId:', userCommitteeId, 'isAdmin:', isAdmin());
    if (isAdmin() || !userCommitteeId) {
      console.log('Owner apiPrefilter - returning empty filter (admin or no committeeId)');
      return {}; // No filter for admin or users without committee
    }
    // Get all buildings for this committee
    const buildingRepo = remult.repo(Building);
    const buildings = await buildingRepo.find({ where: { committeeId: userCommitteeId } });
    const buildingIds = buildings.map(b => b.id);
    if (buildingIds.length === 0) {
      // No buildings, return filter that matches nothing
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Owner>;
    }
    // Get all apartments for these buildings
    const apartmentRepo = remult.repo(Apartment);
    const apartments = await apartmentRepo.find({ where: { buildingId: buildingIds } });
    const apartmentIds = apartments.map(a => a.id);
    if (apartmentIds.length === 0) {
      // No apartments, return filter that matches nothing
      return { id: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Owner>;
    }
    // Remult doesn't support filtering through relations in apiPrefilter easily
    // We'll filter owners by checking if they have any apartment in the list
    // This requires a subquery which Remult doesn't support in apiPrefilter
    // So we return empty filter and let allowApiRead handle the filtering
    console.log('Owner apiPrefilter - returning empty filter (will filter in allowApiRead)');
    return {};
  }
})
export class Owner extends IdEntity {
  @Fields.string({ validate: Validators.required })
  name = '';

  @Fields.string({ allowNull: true, validate: Validators.email })
  email?: string;

  @Fields.string({ allowNull: true })
  phone?: string;

  @Fields.string({ allowNull: true })
  idNumber?: string;

  @Fields.string()
  preferredLanguage = 'he';

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toMany<Owner, Apartment>(() => Apartment, 'ownerId')
  apartments?: Apartment[];
}

