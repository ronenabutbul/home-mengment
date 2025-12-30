import { IUser } from './user.interface';

export class UserModel implements IUser {
  id: string;
  email: string;
  ownerId?: string;
  currentBusinessId?: string;
  currentCommitteeId?: string;
  language: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IUser) {
    this.id = data.id;
    this.email = data.email;
    this.ownerId = data.ownerId;
    this.currentBusinessId = data.currentBusinessId;
    this.currentCommitteeId = data.currentCommitteeId;
    this.language = data.language;
    this.isActive = data.isActive;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}









