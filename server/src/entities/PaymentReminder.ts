import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Apartment } from './Apartment';

@Entity<PaymentReminder>('payment_reminders')
export class PaymentReminder extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  apartmentId = '';

  @Fields.number({ validate: Validators.required, validate: (pr) => pr.month >= 1 && pr.month <= 12 })
  month = new Date().getMonth() + 1;

  @Fields.number({ validate: Validators.required })
  year = new Date().getFullYear();

  @Fields.date()
  sentDate = new Date();

  @Fields.string()
  status = 'sent';

  @Fields.number()
  reminderCount = 1;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<PaymentReminder, Apartment>(() => Apartment, 'apartmentId')
  apartment?: Apartment;
}











