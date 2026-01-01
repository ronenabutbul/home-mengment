import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { SurveyQuestion } from './SurveyQuestion';

@Entity<SurveyOption>('survey_options', {
  allowApiRead: () => true,
  allowApiInsert: () => true,
  allowApiUpdate: () => true,
  allowApiDelete: () => true
})
export class SurveyOption extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  questionId = '';

  @Fields.string({ validate: Validators.required })
  optionText = '';

  @Fields.number()
  orderIndex = 0;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<SurveyOption, SurveyQuestion>(() => SurveyQuestion, 'questionId')
  question?: SurveyQuestion;
}







