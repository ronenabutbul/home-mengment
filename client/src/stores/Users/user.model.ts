import { IUser } from './user.interface';

export class UserModel implements IUser {
  id: string;
  email: string;
  role: string;
  ownerId?: string;
  committeeId?: string;
  language: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IUser) {
    this.id = data.id;
    this.email = data.email;
    this.role = data.role;
    this.ownerId = data.ownerId;
    this.committeeId = data.committeeId;
    this.language = data.language;
    this.isActive = data.isActive;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}








