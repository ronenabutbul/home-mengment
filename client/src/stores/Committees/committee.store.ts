import { makeAutoObservable, runInAction } from 'mobx';
import { CommitteeModel } from './committee.model';
import { committeeService } from './committee.service';
import { ICommittee } from './committee.interface';
import { userStore } from '../Users/user.store';

export class CommitteeStore {
  committees: CommitteeModel[] = [];
  currentCommittee: CommitteeModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadCommittees() {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const data = await committeeService.getAll();
      console.log('loadCommittees - received data:', data);
      runInAction(() => {
        this.committees = data.map(item => new CommitteeModel(item));
        console.log('loadCommittees - committees array:', this.committees.map(c => ({ id: c.id, name: c.name })));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load committees';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async loadCurrentCommittee() {
    const committeeId = userStore.currentUser?.currentCommitteeId;
    if (!committeeId) {
      console.log('loadCurrentCommittee - No currentCommitteeId in user');
      runInAction(() => {
        this.currentCommittee = null;
      });
      return;
    }
    
    try {
      // Use custom endpoint that bypasses apiPrefilter limitations
      const committee = await committeeService.getCurrent();
      runInAction(() => {
        this.currentCommittee = new CommitteeModel(committee);
        // Also add to committees array if not already there
        const index = this.committees.findIndex(c => c.id === committeeId);
        if (index === -1) {
          this.committees.push(this.currentCommittee);
        } else {
          this.committees[index] = this.currentCommittee;
        }
      });
    } catch (error: any) {
      console.error('Failed to load current committee:', error);
      runInAction(() => {
        this.currentCommittee = null;
      });
      throw error;
    }
  }

  async loadCommitteeById(id: string) {
    try {
      const committee = await committeeService.getById(id);
      runInAction(() => {
        const index = this.committees.findIndex(c => c.id === id);
        if (index === -1) {
          this.committees.push(new CommitteeModel(committee));
        } else {
          this.committees[index] = new CommitteeModel(committee);
        }
      });
      return new CommitteeModel(committee);
    } catch (error: any) {
      console.error('Failed to load committee by id:', error);
      throw error;
    }
  }

  async createCommittee(data: Partial<ICommittee>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const newCommittee = await committeeService.create(data);
      runInAction(() => {
        this.committees.push(new CommitteeModel(newCommittee));
        this.isLoading = false;
      });
      return newCommittee;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to create committee';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateCommittee(id: string, data: Partial<ICommittee>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      const updated = await committeeService.update(id, data);
      runInAction(() => {
        const index = this.committees.findIndex(committee => committee.id === id);
        if (index !== -1) {
          this.committees[index] = new CommitteeModel(updated);
        }
        if (this.currentCommittee?.id === id) {
          this.currentCommittee = new CommitteeModel(updated);
        }
        this.isLoading = false;
      });
      return updated;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to update committee';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteCommittee(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await committeeService.delete(id);
      runInAction(() => {
        this.committees = this.committees.filter(committee => committee.id !== id);
        if (this.currentCommittee?.id === id) {
          this.currentCommittee = null;
        }
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to delete committee';
        this.isLoading = false;
      });
      throw error;
    }
  }

  getCommitteeById(id: string): CommitteeModel | undefined {
    return this.committees.find(committee => committee.id === id);
  }

  setCurrentCommittee(committee: CommitteeModel | null) {
    runInAction(() => {
      this.currentCommittee = committee;
    });
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }
}

export const committeeStore = new CommitteeStore();

