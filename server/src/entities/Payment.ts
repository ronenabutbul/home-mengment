import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Receipt } from './Receipt';
import { Apartment } from './Apartment';
import { isTreasurer, isCommitteeMember, isOwner, isAdmin } from '../utils/authorization';

export enum PaymentStatus {
  Pending = 'pending',
  Completed = 'completed',
  Failed = 'failed',
  Cancelled = 'cancelled'
}

@Entity<Payment>('payments', {
  allowApiRead: (payment, c) => {
    if (isTreasurer() || isAdmin()) return true;
    if (isCommitteeMember()) return true; // Allow committee members to read payments
    // Owners can read payments for apartments where they are the tenant (resident)
    if (isOwner() && (payment.apartment?.tenantId === c.user?.ownerId || payment.apartment?.ownerId === c.user?.ownerId)) return true;
    return false;
  },
  allowApiInsert: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiUpdate: () => isTreasurer() || isAdmin(),
  allowApiDelete: () => isAdmin()
})
export class Payment extends IdEntity {
  @Fields.uuid({ allowNull: true })
  receiptId?: string;

  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.number({ validate: Validators.required, validate: (p) => p.amount > 0 })
  amount = 0;

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.dateOnly({ allowNull: true })
  dueDate?: Date;

  @Fields.string({ allowNull: true })
  method?: string;

  @Fields.string()
  status: PaymentStatus = PaymentStatus.Pending;

  @Fields.string({ allowNull: true })
  transactionId?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Payment, Receipt>(() => Receipt, 'receiptId')
  receipt?: Receipt;

  @Relations.toOne<Payment, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;
}

