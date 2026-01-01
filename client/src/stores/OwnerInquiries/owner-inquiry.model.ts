import { makeObservable, observable } from 'mobx';
import { IOwnerInquiry, InquirySubject, InquiryStatus } from './owner-inquiry.interface';
import { ApartmentModel } from '../Apartments/apartment.model';
import { OwnerModel } from '../Owners/owner.model';

export class OwnerInquiryModel implements IOwnerInquiry {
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
  createdAt: Date;
  updatedAt: Date;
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

  constructor(data: IOwnerInquiry) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.ownerId = data.ownerId;
    this.apartmentId = data.apartmentId;
    this.buildingId = data.buildingId;
    this.subject = data.subject;
    this.customSubject = data.customSubject;
    this.content = data.content;
    this.status = data.status;
    this.response = data.response;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.updatedAt = typeof data.updatedAt === 'string' ? new Date(data.updatedAt) : data.updatedAt;
    this.apartment = data.apartment;
    this.building = data.building;
    this.owner = data.owner;

    makeObservable(this, {
      id: observable,
      committeeId: observable,
      ownerId: observable,
      apartmentId: observable,
      buildingId: observable,
      subject: observable,
      customSubject: observable,
      content: observable,
      status: observable,
      response: observable,
      createdAt: observable,
      updatedAt: observable,
      apartment: observable,
      building: observable,
      owner: observable,
    });
  }

  get displaySubject(): string {
    if (this.subject === InquirySubject.Other && this.customSubject) {
      return this.customSubject;
    }
    return this.getSubjectLabel(this.subject);
  }

  getSubjectLabel(subject: InquirySubject): string {
    const labels: Record<InquirySubject, string> = {
      [InquirySubject.Maintenance]: 'תחזוקה ותיקונים',
      [InquirySubject.Cleaning]: 'ניקיון',
      [InquirySubject.Safety]: 'בטיחות',
      [InquirySubject.Neighbors]: 'בעיות שכנים',
      [InquirySubject.Payments]: 'תשלומים וחשבונות',
      [InquirySubject.Parking]: 'בעיות חניה',
      [InquirySubject.Elevator]: 'בעיות מעלית',
      [InquirySubject.Utilities]: 'בעיות מים/חשמל/גז',
      [InquirySubject.Gardening]: 'בעיות גינון',
      [InquirySubject.Security]: 'בעיות אבטחה',
      [InquirySubject.Other]: 'אחר',
    };
    return labels[subject] || subject;
  }

  get statusLabel(): string {
    const labels: Record<InquiryStatus, string> = {
      [InquiryStatus.Open]: 'פתוח',
      [InquiryStatus.InProgress]: 'בטיפול',
      [InquiryStatus.Closed]: 'סגור',
    };
    return labels[this.status] || this.status;
  }
}









