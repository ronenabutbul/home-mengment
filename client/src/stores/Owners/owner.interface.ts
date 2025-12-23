export interface IOwner {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  preferredLanguage: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMonthlyPaymentApartment {
  apartmentId: string;
  apartmentNumber: string;
  buildingName: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'partial';
  receiptId?: string | null;
}

export interface IMonthlyPayment {
  month: number;
  year: number;
  status: 'paid' | 'unpaid' | 'partial';
  amount: number;
  receiptId?: string | null;
  paidAt?: string | null;
  apartments: IMonthlyPaymentApartment[];
}

export interface IOwnerMonthlyPaymentsResponse {
  monthlyPayments: IMonthlyPayment[];
  totalPaid: number;
  totalUnpaid: number;
  unpaidCount: number;
}


