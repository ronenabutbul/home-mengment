import { makeAutoObservable, runInAction } from 'mobx';
import { UserModel } from './user.model';
import { userService } from './user.service';
import { IUser, ICommitteeUser } from './user.interface';

export class UserStore {
  currentUser: UserModel | null = null;
  committeeUsers: ICommitteeUser[] = [];
  isLoading = false;
  isLoadingCommitteeUsers = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
    this.initializeAuth();
  }

  initializeAuth() {
    const token = userService.getToken();
    if (token) {
      userService.setToken(token);
      this.fetchCurrentUser();
    }
  }

  async fetchCurrentUser() {
    try {
      const user = await userService.getCurrentUser();
      runInAction(() => {
        this.currentUser = new UserModel(user);
      });
      // Reload UI preferences after user is loaded
      // Use setTimeout to avoid circular dependency
      setTimeout(() => {
        import('../UI/ui.store').then(({ uiStore }) => {
          uiStore.reloadPreferences();
        }).catch(() => {
          // Silently fail if uiStore is not available
        });
      }, 0);
      return user;
    } catch (error: any) {
      console.error('Failed to fetch current user:', error);
      const status = error.response?.status;
      
      // If token is invalid (401), clear it and user
      if (status === 401) {
        userService.logout();
        runInAction(() => {
          this.currentUser = null;
        });
        throw error;
      }
      
      // For 500 errors or other server errors, don't clear the token or user
      // Keep existing user if available - might be a temporary server issue
      // Only throw error if we don't have a user at all
      if (!this.currentUser) {
        throw error;
      }
      
      // If we have a current user, don't throw - just log the error
      // This allows the app to continue working with cached user data
      console.warn('Failed to refresh user data, but keeping existing user:', error);
      // Return the user data from the existing UserModel
      return {
        id: this.currentUser.id,
        email: this.currentUser.email,
        ownerId: this.currentUser.ownerId,
        currentBusinessId: this.currentUser.currentBusinessId,
        currentCommitteeId: this.currentUser.currentCommitteeId,
        language: this.currentUser.language,
        isActive: this.currentUser.isActive
      };
    }
  }

  async login(email: string, password: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const result = await userService.login(email, password);
      runInAction(() => {
        this.currentUser = new UserModel(result.user);
        this.isLoading = false;
      });
      // Reload UI preferences for the logged-in user
      // Use dynamic import to avoid circular dependency
      setTimeout(() => {
        import('../UI/ui.store').then(({ uiStore }) => {
          uiStore.reloadPreferences();
        }).catch(() => {
          // Silently fail if uiStore is not available
        });
      }, 0);
      return result;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Login failed';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async register(
    email: string, 
    password: string, 
    role?: string
  ) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const result = await userService.register(email, password, role);
      if (result.token && result.user) {
        runInAction(() => {
          this.currentUser = new UserModel(result.user!);
          this.isLoading = false;
        });
      } else {
        runInAction(() => {
          this.isLoading = false;
        });
      }
      return result;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Registration failed';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async requestOTP(email: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await userService.requestOTP(email);
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'OTP request failed';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async verifyOTP(email: string, code: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const result = await userService.verifyOTP(email, code);
      runInAction(() => {
        this.currentUser = new UserModel(result.user);
        this.isLoading = false;
      });
      return result;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'OTP verification failed';
        this.isLoading = false;
      });
      throw error;
    }
  }

  logout() {
    userService.logout();
    // Clear UI preferences on logout
    // Use dynamic import to avoid circular dependency
    import('../UI/ui.store').then(({ uiStore }) => {
      uiStore.clearPreferences();
    }).catch(() => {
      // Silently fail if uiStore is not available
    });
    runInAction(() => {
      this.currentUser = null;
      this.error = null;
    });
  }

  setCurrentUser(user: IUser) {
    runInAction(() => {
      this.currentUser = new UserModel(user);
    });
  }

  async loadCommitteeUsers() {
    runInAction(() => {
      this.isLoadingCommitteeUsers = true;
      this.error = null;
    });
    try {
      const users = await userService.getCommitteeUsers();
      runInAction(() => {
        this.committeeUsers = users;
        this.isLoadingCommitteeUsers = false;
      });
      return users;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to load committee users';
        this.isLoadingCommitteeUsers = false;
      });
      throw error;
    }
  }

  async updateUser(userId: string, data: { email?: string; language?: string }) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await userService.updateUser(userId, data);
      // Reload current user to get updated data
      if (this.currentUser && this.currentUser.id === userId) {
        await this.fetchCurrentUser();
      }
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to update user';
        this.isLoading = false;
      });
      throw error;
    }
  }

  clearError() {
    runInAction(() => {
      this.error = null;
    });
  }

  async setCurrentCommittee(committeeId: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await userService.setCurrentCommittee(committeeId);
      // Refresh user data to get updated currentCommitteeId
      await this.fetchCurrentUser();
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to set current committee';
        this.isLoading = false;
      });
      throw error;
    }
  }

  async setCurrentBusiness(businessId: string | null) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });

    try {
      await userService.setCurrentBusiness(businessId);
      // Refresh user data to get updated currentBusinessId
      await this.fetchCurrentUser();
      runInAction(() => {
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.error || 'Failed to set current business';
        this.isLoading = false;
      });
      throw error;
    }
  }
}

export const userStore = new UserStore();

