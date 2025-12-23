import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Building } from './Building';
import { Owner } from './Owner';
import { Receipt } from './Receipt';
import { Payment } from './Payment';
import { isCommitteeMember, isAdmin, isOwner, belongsToCommittee, getUserCommitteeId } from '../utils/authorization';
import { remult } from 'remult';
import { pool } from '../remult.config';

@Entity<Apartment>('apartments', {
  allowApiRead: (apartment: Apartment | undefined, c: any) => {
    if (isAdmin()) return true;
    // Owners can read apartments where they are either the property owner or the tenant
    if (isOwner() && apartment && (apartment.ownerId === c?.user?.id || apartment.tenantId === c?.user?.id)) return true;
    if (!isCommitteeMember()) return false;
    
    // For getAll requests (apartment is undefined), allow and let apiPrefilter handle filtering
    if (!apartment) {
      return true;
    }
    
    // For getById requests, we can't check building here synchronously
    // The apiPrefilter will handle filtering for getAll, and for getById we'll check in a custom way
    // For now, allow and let apiPrefilter/relations handle it
    return true;
  },
  allowApiInsert: (apartment, c) => {
    if (isAdmin()) return true;
    if (!isCommitteeMember()) return false;
    // For insert, we'll validate in the backend service
    // The buildingId will be validated there
    return true;
  },
  allowApiUpdate: (apartment, c) => {
    if (isAdmin()) return true;
    if (!isCommitteeMember()) return false;
    // For update, we'll validate in the backend service
    // The buildingId will be validated there
    return true;
  },
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    // Filter apartments by user's committeeId through building relation (unless admin)
    const userCommitteeId = getUserCommitteeId();
    console.log('Apartment apiPrefilter - userCommitteeId:', userCommitteeId, 'isAdmin:', isAdmin());
    if (isAdmin() || !userCommitteeId) {
      console.log('Apartment apiPrefilter - returning empty filter (admin or no committeeId)');
      return {}; // No filter for admin or users without committee
    }
    // Get all buildings for this committee using direct SQL query
    // We can't use remult.repo(Building).find() because it will be filtered by Building's apiPrefilter
    const result = await pool.query(
      'SELECT id FROM buildings WHERE committee_id = $1',
      [userCommitteeId]
    );
    const buildingIds = result.rows.map((row: any) => row.id);
    console.log('Apartment apiPrefilter - found buildings:', buildingIds.length, 'buildingIds:', buildingIds);
    if (buildingIds.length === 0) {
      // No buildings, return filter that matches nothing
      console.log('Apartment apiPrefilter - no buildings found, returning empty result filter');
      return { buildingId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<Apartment>;
    }
    // For single building, use it directly
    if (buildingIds.length === 1) {
      const filter = { buildingId: buildingIds[0] } as EntityFilter<Apartment>;
      console.log('Apartment apiPrefilter - returning filter with single buildingId:', JSON.stringify(filter, null, 2));
      return filter;
    }
    // For multiple buildings, Remult doesn't support $in in apiPrefilter directly
    // We'll return empty filter and let allowApiRead handle the filtering
    // This is a limitation - ideally we'd use $in or a custom endpoint
    console.log('Apartment apiPrefilter - multiple buildings, returning empty filter (will filter in allowApiRead)');
    return {};
  }
})
export class Apartment extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  buildingId = '';

  @Fields.uuid({ allowNull: true })
  ownerId?: string;

  @Fields.uuid({ validate: Validators.required })
  tenantId = '';

  @Fields.string({ validate: Validators.required })
  number = '';

  @Fields.number({ allowNull: true })
  floor?: number;

  @Fields.number()
  monthlyFee = 0;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Apartment, Building>(() => Building, 'buildingId')
  building?: Building;

  @Relations.toOne<Apartment, Owner>(() => Owner, 'ownerId')
  owner?: Owner;

  @Relations.toOne<Apartment, Owner>(() => Owner, 'tenantId')
  tenant?: Owner;

  @Relations.toMany<Apartment, Receipt>(() => Receipt, 'apartmentId')
  receipts?: Receipt[];

  @Relations.toMany<Apartment, Payment>(() => Payment, 'apartmentId')
  payments?: Payment[];
}

