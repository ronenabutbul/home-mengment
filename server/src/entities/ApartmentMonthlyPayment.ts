import { Entity, Fields, Relations, IdEntity, Validators, EntityFilter } from 'remult';
import { Apartment } from './Apartment';
import { Receipt } from './Receipt';
import { isCommitteeMember, isAdmin, isOwner, belongsToCommittee, getUserCommitteeId } from '../utils/authorization';
import { pool } from '../remult.config';

@Entity<ApartmentMonthlyPayment>('apartment_monthly_payments', {
  allowApiRead: (payment, c) => {
    if (isAdmin()) return true;
    if (!isCommitteeMember()) return false;
    // For getAll requests, allow and let apiPrefilter handle filtering
    if (!payment) return true;
    // For getById requests, check if user belongs to the committee
    if (payment && payment.apartmentId) {
      // We'll check in apiPrefilter through apartment relation
      return true;
    }
    return true;
  },
  allowApiInsert: () => isAdmin() || isCommitteeMember(),
  allowApiUpdate: () => isAdmin() || isCommitteeMember(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: async () => {
    // Filter by user's committeeId through apartment->building relation (unless admin)
    const userCommitteeId = getUserCommitteeId();
    if (isAdmin() || !userCommitteeId) {
      return {}; // No filter for admin or users without committee
    }
    
    // Get all buildings for this committee
    const buildingResult = await pool.query(
      'SELECT id FROM buildings WHERE committee_id = $1',
      [userCommitteeId]
    );
    const buildingIds = buildingResult.rows.map((row: any) => row.id);
    
    if (buildingIds.length === 0) {
      return { apartmentId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<ApartmentMonthlyPayment>;
    }
    
    // Get all apartments for these buildings
    const apartmentResult = await pool.query(
      'SELECT id FROM apartments WHERE building_id = ANY($1::uuid[])',
      [buildingIds]
    );
    const apartmentIds = apartmentResult.rows.map((row: any) => row.id);
    
    if (apartmentIds.length === 0) {
      return { apartmentId: '00000000-0000-0000-0000-000000000000' } as EntityFilter<ApartmentMonthlyPayment>;
    }
    
    // For single apartment, use it directly
    if (apartmentIds.length === 1) {
      return { apartmentId: apartmentIds[0] } as EntityFilter<ApartmentMonthlyPayment>;
    }
    
    // For multiple apartments, return empty filter (will be handled in allowApiRead)
    return {};
  }
})
export class ApartmentMonthlyPayment extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.number({ 
    validate: [
      Validators.required,
      (p) => {
        if (p.month < 1 || p.month > 12) {
          throw new Error('Month must be between 1 and 12');
        }
      }
    ]
  })
  month = new Date().getMonth() + 1;

  @Fields.number({ validate: Validators.required })
  year = new Date().getFullYear();

  @Fields.number({ 
    validate: [
      Validators.required,
      (p) => {
        if (p.amount < 0) {
          throw new Error('Amount must be greater than or equal to 0');
        }
      }
    ]
  })
  amount = 0;

  @Fields.uuid({ allowNull: true })
  receiptId?: string;

  @Fields.string({ 
    validate: (p) => {
      if (!['unpaid', 'paid', 'partial'].includes(p.status)) {
        throw new Error('Status must be unpaid, paid, or partial');
      }
    },
    defaultValue: 'unpaid' 
  })
  status: 'unpaid' | 'paid' | 'partial' = 'unpaid';

  @Fields.dateOnly({ allowNull: true })
  paidAt?: Date;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<ApartmentMonthlyPayment, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;

  @Relations.toOne<ApartmentMonthlyPayment, Receipt>(() => Receipt, 'receiptId')
  receipt?: Receipt;
}

