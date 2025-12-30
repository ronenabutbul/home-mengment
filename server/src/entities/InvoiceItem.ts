import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Invoice } from './Invoice';
import { isTreasurer, isAdmin, isCommitteeMember } from '../utils/authorization';

@Entity<InvoiceItem>('invoice_items', {
  allowApiRead: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiInsert: () => isTreasurer() || isAdmin() || isCommitteeMember(),
  allowApiUpdate: () => isTreasurer() || isAdmin(),
  allowApiDelete: () => isTreasurer() || isAdmin()
})
export class InvoiceItem extends IdEntity {
  @Fields.uuid({ validate: Validators.required, dbName: 'invoice_id' })
  invoiceId = '';

  @Fields.string({ validate: Validators.required })
  description = '';

  @Fields.number({ validate: Validators.required, validate: (i) => i.quantity > 0 })
  quantity = 1;

  @Fields.number({ validate: Validators.required, dbName: 'unit_price' })
  unitPrice = 0;

  @Fields.number({ dbName: 'vat_rate' })
  vatRate = 18.00;

  @Fields.number({ validate: Validators.required, dbName: 'vat_amount' })
  vatAmount = 0;

  @Fields.number({ validate: Validators.required, dbName: 'total_amount' })
  totalAmount = 0;

  @Fields.string({ allowNull: true })
  sku?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<InvoiceItem, Invoice>(() => Invoice, 'invoiceId')
  invoice?: Invoice;
}

