export enum CommitteeInquirySubject {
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

export interface ICommitteeInquiry {
  id: string;
  committeeId: string;
  ownerId: string;
  apartmentId: string;
  buildingId: string;
  subject: CommitteeInquirySubject;
  content: string;
  isRead: boolean;
  lastViewedByOwner?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  owner?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  };
  apartment?: {
    id: string;
    number: string;
  };
  building?: {
    id: string;
    name: string;
  };
  ownerName?: string;
  apartmentNumber?: string;
  buildingName?: string;
}







