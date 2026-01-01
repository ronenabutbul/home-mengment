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

export enum QuestionType {
  SingleChoice = 'single_choice',
  MultipleChoice = 'multiple_choice',
  Text = 'text',
  Rating = 'rating',
  YesNo = 'yes_no'
}

export interface ISurveyOption {
  id: string;
  questionId: string;
  optionText: string;
  orderIndex: number;
  createdAt: Date | string;
}

export interface ISurveyQuestion {
  id: string;
  surveyId: string;
  questionText: string;
  questionType: QuestionType;
  isRequired: boolean;
  orderIndex: number;
  createdAt: Date | string;
  options?: ISurveyOption[];
}

export interface ISurvey {
  id: string;
  committeeId: string;
  title: string;
  description?: string;
  type: SurveyType;
  recipientType: RecipientType;
  status: SurveyStatus;
  deadline?: Date | string;
  allowAnonymous: boolean;
  createdBy: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  questions?: ISurveyQuestion[];
  participantsCount?: number;
  responsesCount?: number;
  viewedAt?: Date | string;
  respondedAt?: Date | string;
  hasResponded?: boolean;
  existingResponses?: ISurveyResponse[];
}

export interface ISurveyResponse {
  id: string;
  surveyId: string;
  questionId: string;
  ownerId?: string;
  responseData: any;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ISurveyParticipant {
  id: string;
  surveyId: string;
  ownerId: string;
  sentAt: Date | string;
  viewedAt?: Date | string;
  respondedAt?: Date | string;
  createdAt: Date | string;
}

export interface ISurveyStats {
  questions: Array<{
    id: string;
    questionText: string;
    questionType: QuestionType;
    optionStats?: Array<{
      option_id: string;
      option_text: string;
      count: number;
    }>;
    totalResponses?: number;
    ratingStats?: {
      average: number;
      min: number;
      max: number;
      count: number;
    };
    yesNoStats?: {
      yes_count: number;
      no_count: number;
      total: number;
    };
    textStats?: {
      count: number;
    };
  }>;
  participants: {
    total_participants: number;
    responded_count: number;
    viewed_count?: number;
  };
}

export interface ISurveyResults {
  survey: {
    id: string;
    title: string;
    description?: string;
    type: SurveyType;
    status: SurveyStatus;
  };
  questions: Array<{
    id: string;
    questionText: string;
    questionType: QuestionType;
    optionStats?: Array<{
      option_id: string;
      option_text: string;
      count: number;
    }>;
    totalResponses?: number;
    ratingStats?: {
      average: number;
      min: number;
      max: number;
      count: number;
    };
    yesNoStats?: {
      yes_count: number;
      no_count: number;
      total: number;
    };
    textStats?: {
      count: number;
    };
  }>;
  participants: {
    total_participants: number;
    responded_count: number;
  };
}







