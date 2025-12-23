import { makeObservable, observable } from 'mobx';
import { ISurvey, ISurveyQuestion, ISurveyOption, ISurveyResponse, SurveyType, SurveyStatus, RecipientType, QuestionType } from './survey.interface';

export class SurveyModel implements ISurvey {
  id: string;
  committeeId: string;
  title: string;
  description?: string;
  type: SurveyType;
  recipientType: RecipientType;
  status: SurveyStatus;
  deadline?: Date;
  allowAnonymous: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  questions?: ISurveyQuestion[];
  participantsCount?: number;
  responsesCount?: number;
  viewedAt?: Date;
  respondedAt?: Date;
  hasResponded?: boolean;
  existingResponses?: ISurveyResponse[];

  constructor(data: ISurvey) {
    this.id = data.id;
    this.committeeId = data.committeeId;
    this.title = data.title;
    this.description = data.description;
    this.type = data.type;
    this.recipientType = data.recipientType;
    this.status = data.status;
    this.deadline = data.deadline ? (typeof data.deadline === 'string' ? new Date(data.deadline) : data.deadline) : undefined;
    this.allowAnonymous = data.allowAnonymous;
    this.createdBy = data.createdBy;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.updatedAt = typeof data.updatedAt === 'string' ? new Date(data.updatedAt) : data.updatedAt;
    this.questions = data.questions?.map(q => ({
      id: q.id,
      surveyId: q.surveyId,
      questionText: q.questionText,
      questionType: q.questionType,
      isRequired: q.isRequired,
      orderIndex: q.orderIndex,
      createdAt: typeof q.createdAt === 'string' ? new Date(q.createdAt) : q.createdAt,
      options: q.options,
    }));
    this.participantsCount = data.participantsCount;
    this.responsesCount = data.responsesCount;
    this.viewedAt = data.viewedAt ? (typeof data.viewedAt === 'string' ? new Date(data.viewedAt) : data.viewedAt) : undefined;
    this.respondedAt = data.respondedAt ? (typeof data.respondedAt === 'string' ? new Date(data.respondedAt) : data.respondedAt) : undefined;
    this.hasResponded = data.hasResponded;
    this.existingResponses = data.existingResponses;

    makeObservable(this, {
      id: observable,
      committeeId: observable,
      title: observable,
      description: observable,
      type: observable,
      recipientType: observable,
      status: observable,
      deadline: observable,
      allowAnonymous: observable,
      createdBy: observable,
      createdAt: observable,
      updatedAt: observable,
      questions: observable,
      participantsCount: observable,
      responsesCount: observable,
      viewedAt: observable,
      respondedAt: observable,
      hasResponded: observable,
      existingResponses: observable,
    });
  }
}

export class SurveyQuestionModel implements ISurveyQuestion {
  id: string;
  surveyId: string;
  questionText: string;
  questionType: QuestionType;
  isRequired: boolean;
  orderIndex: number;
  createdAt: Date;
  options?: ISurveyOption[];

  constructor(data: ISurveyQuestion) {
    this.id = data.id;
    this.surveyId = data.surveyId;
    this.questionText = data.questionText;
    this.questionType = data.questionType;
    this.isRequired = data.isRequired;
    this.orderIndex = data.orderIndex;
    this.createdAt = typeof data.createdAt === 'string' ? new Date(data.createdAt) : data.createdAt;
    this.options = data.options;

    makeObservable(this, {
      id: observable,
      surveyId: observable,
      questionText: observable,
      questionType: observable,
      isRequired: observable,
      orderIndex: observable,
      createdAt: observable,
      options: observable,
    });
  }
}

