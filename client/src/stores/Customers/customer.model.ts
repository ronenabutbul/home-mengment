import { ICustomer } from './customer.interface';

export class CustomerModel implements ICustomer {
  id: string = '';
  businessId: string = '';
  name: string = '';
  email?: string;
  phone?: string;
  idNumber?: string;
  taxId?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  preferredLanguage?: string;
  isActive: boolean = true;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(data?: Partial<ICustomer>) {
    if (data) {
      Object.assign(this, data);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
    }
  }
}


