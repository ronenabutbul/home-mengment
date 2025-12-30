export interface IUser {
  id: string;
  email: string;
  ownerId?: string;
  currentBusinessId?: string;
  currentCommitteeId?: string;
  language: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommitteeUser {
  id: string;
  email: string;
  role: string;
  ownerId?: string;
  isActive: boolean;
  name?: string | null;
}

export enum UserRole {
  SuperAdmin = 'SuperAdmin',
  CommitteeMember = 'CommitteeMember',
  Treasurer = 'Treasurer',
  Owner = 'Owner'
}


