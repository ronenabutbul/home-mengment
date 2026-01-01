import { IOwner } from './owner.interface';

export class OwnerModel implements IOwner {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  preferredLanguage: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IOwner) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.phone = data.phone;
    this.idNumber = data.idNumber;
    this.preferredLanguage = data.preferredLanguage;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}











