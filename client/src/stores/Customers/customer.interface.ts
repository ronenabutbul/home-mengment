export interface ICustomer {
  id: string;
  businessId: string;
  name: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  taxId?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  preferredLanguage?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}


