import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Receipt } from './Receipt';
import { isTreasurer, isCommitteeMember, isAdmin, getUserCommitteeId } from '../utils/authorization';

@Entity<ReceiptItem>('receipt_items', {
  allowApiRead: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiInsert: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiUpdate: () => isTreasurer() || isAdmin(),
  allowApiDelete: () => isAdmin(),
})
export class ReceiptItem extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  receiptId = '';

  @Fields.string({ validate: Validators.required })
  description = '';

  @Fields.number({ validate: Validators.required, validate: (r) => r.quantity > 0 })
  quantity = 1;

  @Fields.number({ validate: Validators.required, validate: (r) => r.unitPrice > 0 })
  unitPrice = 0;

  @Fields.number({ validate: Validators.required, validate: (r) => r.totalAmount > 0 })
  totalAmount = 0;

  @Fields.string({ allowNull: true })
  sku?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<ReceiptItem, Receipt>(() => Receipt, 'receiptId')
  receipt?: Receipt;
}











