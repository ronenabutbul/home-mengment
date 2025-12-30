import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Business } from './Business';
import { Committee } from './Committee';
import { Contractor } from './Contractor';

@Entity<Expense>('expenses')
export class Expense extends IdEntity {
  @Fields.uuid({ allowNull: true, dbName: 'business_id' })
  businessId?: string;

  @Fields.uuid({ allowNull: true, dbName: 'committee_id' })
  committeeId?: string;

  @Fields.number({ validate: Validators.required, validate: (e) => e.amount > 0 })
  amount = 0;

  @Fields.dateOnly({ validate: Validators.required })
  date = new Date();

  @Fields.string({ allowNull: true })
  description?: string;

  @Fields.string({ allowNull: true })
  category?: string;

  @Fields.uuid({ allowNull: true })
  contractorId?: string;

  @Fields.string({ allowNull: true })
  documentPath?: string;

  @Fields.number({ allowNull: true, dbName: 'vat_amount' })
  vatAmount?: number;

  @Fields.number({ allowNull: true, dbName: 'vat_rate' })
  vatRate?: number;

  @Fields.string({ allowNull: true, dbName: 'supplier_tax_id' })
  supplierTaxId?: string;

  @Fields.string({ allowNull: true, dbName: 'invoice_number' })
  invoiceNumber?: string;

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Expense, Business>(() => Business, 'businessId')
  business?: Business;

  @Relations.toOne<Expense, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toOne<Expense, Contractor>(() => Contractor, 'contractorId')
  contractor?: Contractor;
}








