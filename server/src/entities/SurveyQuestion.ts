import { Entity, Fields, Relations, IdEntity, Validators } from 'remult';
import { Survey } from './Survey';

export enum QuestionType {
  SingleChoice = 'single_choice',
  MultipleChoice = 'multiple_choice',
  Text = 'text',
  Rating = 'rating',
  YesNo = 'yes_no'
}

@Entity<SurveyQuestion>('survey_questions', {
  allowApiRead: () => true,
  allowApiInsert: () => true,
  allowApiUpdate: () => true,
  allowApiDelete: () => true
})
export class SurveyQuestion extends IdEntity {
  @Fields.uuid({ validate: Validators.required })
  surveyId = '';

  @Fields.string({ validate: Validators.required })
  questionText = '';

  @Fields.string({ validate: Validators.required })
  questionType: QuestionType = QuestionType.SingleChoice;

  @Fields.boolean()
  isRequired = false;

  @Fields.number()
  orderIndex = 0;

  @Fields.createdAt()
  createdAt = new Date();

  @Relations.toOne<SurveyQuestion, Survey>(() => Survey, 'surveyId')
  survey?: Survey;
}







