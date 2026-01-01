export enum InquirySubject {
  Maintenance = 'maintenance',
  Cleaning = 'cleaning',
  Safety = 'safety',
  Neighbors = 'neighbors',
  Payments = 'payments',
  Parking = 'parking',
  Elevator = 'elevator',
  Utilities = 'utilities',
  Gardening = 'gardening',
  Security = 'security',
  Other = 'other'
}

export enum InquiryStatus {
  Open = 'open',
  InProgress = 'in_progress',
  Closed = 'closed'
}

export interface IOwnerInquiry {
  id: string;
  committeeId: string;
  ownerId: string;
  apartmentId: string;
  buildingId: string;
  subject: InquirySubject;
  customSubject?: string;
  content: string;
  status: InquiryStatus;
  response?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  apartment?: {
    id: string;
    number: string;
  };
  building?: {
    id: string;
    name: string;
  };
  owner?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  };
}









