import { makeAutoObservable, runInAction } from 'mobx';
import { DisplayMode, UIPreferences } from './ui.interface';
import { userStore } from '../Users/user.store';

export class UIStore {
  // NotificationsModal state
  isNotificationsModalVisible: boolean = false;
  notificationsModalClosedByUser: boolean = false;
  lastUnreadSurveysCount: number = 0;
  hasShownNotificationsModalAfterLogin: boolean = false;
  notificationsLoaded: boolean = false;

  // Sidebar state
  sidebarCollapsed: boolean = false;

  // Display preferences
  displayMode: DisplayMode = 'table';
  activeTabs: Record<string, string> = {};

  // Modal visibility states (optional - for sharing between components)
  buildingModalVisible: boolean = false;
  apartmentModalVisible: boolean = false;
  ownerModalVisible: boolean = false;
  expenseModalVisible: boolean = false;
  createReceiptModalVisible: boolean = false;

  // Selected items (optional)
  selectedInquiryId: string | null = null;
  editingBuildingId: string | null = null;
  editingApartmentId: string | null = null;
  editingOwnerId: string | null = null;

  constructor() {
    makeAutoObservable(this);
    // Load sidebar state from localStorage
    this.loadSidebarState();
    // Don't load preferences in constructor to avoid circular dependency
    // Preferences will be loaded when user logs in via reloadPreferences()
  }

  private getStorageKey(): string {
    try {
      // Use dynamic import to avoid circular dependency
      const userId = userStore?.currentUser?.id;
      return userId ? `ui_preferences_${userId}` : 'ui_preferences_guest';
    } catch (error) {
      // If userStore is not initialized yet, use guest key
      return 'ui_preferences_guest';
    }
  }

  loadSidebarState() {
    try {
      const saved = localStorage.getItem('sidebarCollapsed');
      if (saved !== null) {
        this.sidebarCollapsed = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load sidebar state:', error);
    }
  }

  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    this.saveSidebarState();
  }

  setSidebarCollapsed(collapsed: boolean) {
    this.sidebarCollapsed = collapsed;
    this.saveSidebarState();
  }

  private saveSidebarState() {
    try {
      localStorage.setItem('sidebarCollapsed', JSON.stringify(this.sidebarCollapsed));
    } catch (error) {
      console.error('Failed to save sidebar state:', error);
    }
  }

  loadPreferences() {
    try {
      const key = this.getStorageKey();
      const saved = localStorage.getItem(key);
      if (saved) {
        const preferences: UIPreferences = JSON.parse(saved);
        runInAction(() => {
          if (preferences.displayMode) {
            this.displayMode = preferences.displayMode;
          }
          if (preferences.activeTabs) {
            this.activeTabs = preferences.activeTabs;
          }
          if (preferences.notificationsModalClosedByUser !== undefined) {
            this.notificationsModalClosedByUser = preferences.notificationsModalClosedByUser;
          }
        });
      } else {
        // Reset to defaults if no saved preferences
        runInAction(() => {
          this.displayMode = 'table';
          this.activeTabs = {};
          this.notificationsModalClosedByUser = false;
        });
      }
    } catch (error) {
      console.error('Failed to load UI preferences:', error);
    }
  }

  reloadPreferences() {
    // Reload preferences when user logs in (to get user-specific preferences)
    this.loadPreferences();
  }

  private savePreferences() {
    try {
      const key = this.getStorageKey();
      const preferences: UIPreferences = {
        displayMode: this.displayMode,
        activeTabs: this.activeTabs,
        notificationsModalClosedByUser: this.notificationsModalClosedByUser,
      };
      localStorage.setItem(key, JSON.stringify(preferences));
    } catch (error) {
      console.error('Failed to save UI preferences:', error);
    }
  }

  // NotificationsModal methods
  setNotificationsModalVisible(visible: boolean) {
    this.isNotificationsModalVisible = visible;
    if (!visible) {
      this.hasShownNotificationsModalAfterLogin = false;
    }
  }

  closeNotificationsModal() {
    this.isNotificationsModalVisible = false;
    this.notificationsModalClosedByUser = true;
    this.savePreferences();
  }

  resetNotificationsModalState() {
    this.isNotificationsModalVisible = false;
    this.notificationsModalClosedByUser = false;
    this.lastUnreadSurveysCount = 0;
    this.hasShownNotificationsModalAfterLogin = false;
    this.notificationsLoaded = false;
  }

  setLastUnreadSurveysCount(count: number) {
    this.lastUnreadSurveysCount = count;
  }

  setNotificationsLoaded(loaded: boolean) {
    this.notificationsLoaded = loaded;
  }

  setHasShownNotificationsModalAfterLogin(shown: boolean) {
    this.hasShownNotificationsModalAfterLogin = shown;
  }

  // Display preferences methods
  setDisplayMode(mode: DisplayMode) {
    this.displayMode = mode;
    this.savePreferences();
  }

  setActiveTab(tab: string, page?: string) {
    if (page) {
      this.activeTabs[page] = tab;
    } else {
      // If no page specified, use a default key
      this.activeTabs['default'] = tab;
    }
    this.savePreferences();
  }

  getActiveTab(page?: string): string | undefined {
    if (page) {
      return this.activeTabs[page];
    }
    return this.activeTabs['default'];
  }

  // Modal visibility methods
  setBuildingModalVisible(visible: boolean) {
    this.buildingModalVisible = visible;
  }

  setApartmentModalVisible(visible: boolean) {
    this.apartmentModalVisible = visible;
  }

  setOwnerModalVisible(visible: boolean) {
    this.ownerModalVisible = visible;
  }

  setExpenseModalVisible(visible: boolean) {
    this.expenseModalVisible = visible;
  }

  setCreateReceiptModalVisible(visible: boolean) {
    this.createReceiptModalVisible = visible;
  }

  // Selected items methods
  setSelectedInquiryId(id: string | null) {
    this.selectedInquiryId = id;
  }

  setEditingBuildingId(id: string | null) {
    this.editingBuildingId = id;
  }

  setEditingApartmentId(id: string | null) {
    this.editingApartmentId = id;
  }

  setEditingOwnerId(id: string | null) {
    this.editingOwnerId = id;
  }

  // Clear all preferences (called on logout)
  clearPreferences() {
    runInAction(() => {
      this.isNotificationsModalVisible = false;
      this.notificationsModalClosedByUser = false;
      this.lastUnreadSurveysCount = 0;
      this.hasShownNotificationsModalAfterLogin = false;
      this.notificationsLoaded = false;
      this.displayMode = 'table';
      this.activeTabs = {};
      this.buildingModalVisible = false;
      this.apartmentModalVisible = false;
      this.ownerModalVisible = false;
      this.expenseModalVisible = false;
      this.createReceiptModalVisible = false;
      this.selectedInquiryId = null;
      this.editingBuildingId = null;
      this.editingApartmentId = null;
      this.editingOwnerId = null;
    });

    // Clear from localStorage
    try {
      const key = this.getStorageKey();
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to clear UI preferences:', error);
    }
  }
}

export const uiStore = new UIStore();

