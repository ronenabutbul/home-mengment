import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Committee } from './Committee';
import { User } from './User';
import { isAdmin, isCommitteeMember, isOwner, getUserCommitteeId } from '../utils/authorization';

export enum SurveyType {
  Survey = 'survey',
  Vote = 'vote'
}

export enum SurveyStatus {
  Draft = 'draft',
  Published = 'published',
  Closed = 'closed'
}

export enum RecipientType {
  Owners = 'owners',
  Tenants = 'tenants',
  Both = 'both'
}

@Entity<Survey>('surveys', {
  allowApiRead: (survey, c) => {
    if (isAdmin()) return true;
    
    if (!survey) return true;
    
    if (isCommitteeMember()) {
      const userCommitteeId = getUserCommitteeId();
      return survey.committeeId === userCommitteeId;
    }
    
    if (isOwner()) {
      const userCommitteeId = getUserCommitteeId();
      return survey.committeeId === userCommitteeId && survey.status === SurveyStatus.Published;
    }
    
    return false;
  },
  allowApiInsert: () => isCommitteeMember() || isAdmin(),
  allowApiUpdate: () => isCommitteeMember() || isAdmin(),
  allowApiDelete: () => isAdmin(),
  apiPrefilter: () => {
    const userCommitteeId = getUserCommitteeId();
    
    if (isAdmin() || !userCommitteeId) {
      return {};
    }
    
    // For owners, only show published surveys
    if (isOwner()) {
      return { committeeId: userCommitteeId, status: SurveyStatus.Published } as any;
    }
    
    // For committee members, show all surveys in their committee
    return { committeeId: userCommitteeId } as any;
  }
})
export class Survey extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  committeeId = '';

  @Fields.string({ validate: Validators.required })
  title = '';

  @Fields.string()
  description = '';

  @Fields.string({ validate: Validators.required })
  type: SurveyType = SurveyType.Survey;

  @Fields.string({ validate: Validators.required })
  recipientType: RecipientType = RecipientType.Both;

  @Fields.string()
  status: SurveyStatus = SurveyStatus.Draft;

  @Fields.date({ allowNull: true })
  deadline?: Date;

  @Fields.boolean()
  allowAnonymous = false;

  @Fields.uuid({ validate: Validators.required })
  createdBy = '';

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<Survey, Committee>(() => Committee, 'committeeId')
  committee?: Committee;

  @Relations.toOne<Survey, User>(() => User, 'createdBy')
  creator?: User;
}







