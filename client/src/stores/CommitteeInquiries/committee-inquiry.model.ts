import { makeObservable, observable } from 'mobx';
import { ICommitteeInquiry, CommitteeInquirySubject } from './committee-inquiry.interface';

export class CommitteeInquiryModel implements ICommitteeInquiry {
  id: string;
  committeeId: string;
  ownerId: string;
  apartmentId: string;
  buildingId: string;
  subject: CommitteeInquirySubject;
  content: string;
  isRead: boolean;
  lastViewedByOwner?: Date;
  createdAt: Date;
  updatedAt: Date;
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

  constructor(data: ICommitteeInquiry) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.ownerId = data.ownerId;
    this.apartmentId = data.apartmentId;
    this.buildingId = data.buildingId;
    this.subject = data.subject;
    this.content = data.content;
    this.isRead = data.isRead;
    this.lastViewedByOwner = data.lastViewedByOwner 
      ? (typeof data.lastViewedByOwner === 'string' ? new Date(data.lastViewedByOwner) : data.lastViewedByOwner)
      : undefined;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.updatedAt = typeof data.updatedAt === 'string' ? new Date(data.updatedAt) : data.updatedAt;
    this.owner = data.owner;
    this.apartment = data.apartment;
    this.building = data.building;
    this.ownerName = data.ownerName || data.owner?.name;
    this.apartmentNumber = data.apartmentNumber || data.apartment?.number;
    this.buildingName = data.buildingName || data.building?.name;

    makeObservable(this, {
      id: observable,
      committeeId: observable,
      ownerId: observable,
      apartmentId: observable,
      buildingId: observable,
      subject: observable,
      content: observable,
      isRead: observable,
      lastViewedByOwner: observable,
      createdAt: observable,
      updatedAt: observable,
      owner: observable,
      apartment: observable,
      building: observable,
      ownerName: observable,
      apartmentNumber: observable,
      buildingName: observable,
    });
  }

  get displaySubject(): string {
    const subjectMap: Record<CommitteeInquirySubject, string> = {
      [CommitteeInquirySubject.Maintenance]: 'תחזוקה ותיקונים',
      [CommitteeInquirySubject.Cleaning]: 'ניקיון',
      [CommitteeInquirySubject.Safety]: 'בטיחות',
      [CommitteeInquirySubject.Neighbors]: 'בעיות שכנים',
      [CommitteeInquirySubject.Payments]: 'תשלומים וחשבונות',
      [CommitteeInquirySubject.Parking]: 'בעיות חניה',
      [CommitteeInquirySubject.Elevator]: 'בעיות מעלית',
      [CommitteeInquirySubject.Utilities]: 'בעיות מים/חשמל/גז',
      [CommitteeInquirySubject.Gardening]: 'בעיות גינון',
      [CommitteeInquirySubject.Security]: 'בעיות אבטחה',
      [CommitteeInquirySubject.Other]: 'אחר',
    };
    return subjectMap[this.subject] || 'אחר';
  }
}







