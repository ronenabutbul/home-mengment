import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Survey } from './Survey';
import { SurveyQuestion } from './SurveyQuestion';
import { Owner } from './Owner';

@Entity<SurveyResponse>('survey_responses', {
  allowApiRead: () => true,
  allowApiInsert: () => true,
  allowApiUpdate: () => true,
  allowApiDelete: () => true
})
export class SurveyResponse extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  surveyId = '';

  @Fields.uuid({ validate: Validators.required })
  questionId = '';

  @Fields.uuid({ allowNull: true })
  ownerId?: string;

  @Fields.json()
  responseData: any = {};

  @Fields.createdAt()
  createdAt = new Date();

  @Fields.updatedAt()
  updatedAt = new Date();

  @Relations.toOne<SurveyResponse, Survey>(() => Survey, 'surveyId')
  survey?: Survey;

  @Relations.toOne<SurveyResponse, SurveyQuestion>(() => SurveyQuestion, 'questionId')
  question?: SurveyQuestion;

  @Relations.toOne<SurveyResponse, Owner>(() => Owner, 'ownerId')
  owner?: Owner;
}







