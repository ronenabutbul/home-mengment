import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Survey } from './Survey';
import { Owner } from './Owner';

@Entity<SurveyParticipant>('survey_participants', {
  allowApiRead: () => true,
  allowApiInsert: () => true,
  allowApiUpdate: () => true,
  allowApiDelete: () => true
})
export class SurveyParticipant extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  surveyId = '';

  @Fields.uuid({ validate: Validators.required })
  ownerId = '';

  @Fields.createdAt()
  sentAt = new Date();

  @Fields.date({ allowNull: true })
  viewedAt?: Date;

  @Fields.date({ allowNull: true })
  respondedAt?: Date;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<SurveyParticipant, Survey>(() => Survey, 'surveyId')
  survey?: Survey;

  @Relations.toOne<SurveyParticipant, Owner>(() => Owner, 'ownerId')
  owner?: Owner;
}







