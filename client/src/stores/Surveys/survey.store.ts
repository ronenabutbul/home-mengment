import { makeAutoObservable, runInAction } from 'mobx';
import { SurveyModel } from './survey.model';
import { surveyService } from './survey.service';
import { ISurvey, ISurveyStats, ISurveyResults } from './survey.interface';

export class SurveyStore {
  surveys: SurveyModel[] = [];
  ownerSurveys: SurveyModel[] = [];
  currentSurvey: SurveyModel | null = null;
  currentStats: ISurveyStats | null = null;
  currentResults: ISurveyResults | null = null;
  responsesTable: { questions: any[]; data: any[] } | null = null;
  isLoading = false;
  error: string | null = null;
  unreadCount: number = 0;

  constructor() {
    makeAutoObservable(this);
  }

  async loadSurveys() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const surveys = await surveyService.getAll();
      runInAction(() => {
        this.surveys = surveys.map(s => new SurveyModel(s));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load surveys';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadSurveyById(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const survey = await surveyService.getById(id);
      runInAction(() => {
        this.currentSurvey = new SurveyModel(survey);
        this.isLoading = false;
      });
      return this.currentSurvey;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async createSurvey(data: {
    committeeId: string;
    title: string;
    description?: string;
    type: string;
    recipientType: string;
    deadline?: string;
    allowAnonymous?: boolean;
    questions: Array<{
      questionText: string;
      questionType: string;
      isRequired?: boolean;
      options?: Array<{ optionText: string }>;
    }>;
  }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const survey = await surveyService.create(data);
      runInAction(() => {
        this.surveys.unshift(new SurveyModel(survey));
        this.isLoading = false;
      });
      return survey;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to create survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateSurvey(id: string, data: {
    title: string;
    description?: string;
    type: string;
    recipientType: string;
    deadline?: string;
    allowAnonymous?: boolean;
    questions: Array<{
      questionText: string;
      questionType: string;
      isRequired?: boolean;
      options?: Array<{ optionText: string }>;
    }>;
  }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await surveyService.update(id, data);
      await this.loadSurveys();
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to update survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteSurvey(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await surveyService.delete(id);
      runInAction(() => {
        this.surveys = this.surveys.filter(s => s.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to delete survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async publishSurvey(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await surveyService.publish(id);
      await this.loadSurveys();
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to publish survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async closeSurvey(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await surveyService.close(id);
      await this.loadSurveys();
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to close survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadStats(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const stats = await surveyService.getStats(id);
      runInAction(() => {
        this.currentStats = stats;
        this.isLoading = false;
      });
      return stats;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load stats';
        this.isLoading = false;
      });
      throw error;
    }
  }

  // Owner methods
  async loadOwnerSurveys() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const surveys = await surveyService.getOwnerSurveys();
      runInAction(() => {
        this.ownerSurveys = surveys.map(s => new SurveyModel(s));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load surveys';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadOwnerSurvey(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const survey = await surveyService.getOwnerSurvey(id);
      runInAction(() => {
        this.currentSurvey = new SurveyModel(survey);
        this.isLoading = false;
      });
      return this.currentSurvey;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load survey';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async submitResponse(id: string, responses: Array<{ questionId: string; responseData: any }>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await surveyService.submitResponse(id, responses);
      // Reload the current survey to get updated hasResponded status and existing responses
      if (this.currentSurvey?.id === id) {
        await this.loadOwnerSurvey(id);
      }
      // Reload surveys list to get updated hasResponded status from server
      await this.loadOwnerSurveys();
      // Update unread count after submitting response
      await this.loadUnreadCount();
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to submit response';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async markAsViewed(id: string) {
    try {
      await surveyService.markAsViewed(id);
      runInAction(() => {
        const survey = this.ownerSurveys.find(s => s.id === id);
        if (survey) {
          survey.viewedAt = new Date();
        }
      });
    } catch (error: any) {
      console.error('Failed to mark survey as viewed:', error);
      throw error;
    }
  }

  async loadResults(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const results = await surveyService.getResults(id);
      runInAction(() => {
        this.currentResults = results;
        this.isLoading = false;
      });
      return results;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load results';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadResponsesTable(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const table = await surveyService.getResponsesTable(id);
      runInAction(() => {
        this.responsesTable = table;
        this.isLoading = false;
      });
      return table;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || error.message || 'Failed to load responses table';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadUnreadCount() {
    try {
      const count = await surveyService.getUnreadCount();
      runInAction(() => {
        this.unreadCount = count;
      });
      return count;
    } catch (error: any) {
      console.error('Failed to load unread surveys count:', error);
      runInAction(() => {
        this.unreadCount = 0;
      });
      return 0;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }

  clearCurrentSurvey() {
    runInAction(() => {
      this.currentSurvey = null;
      this.currentStats = null;
      this.currentResults = null;
    });
  }
}

export const surveyStore = new SurveyStore();

