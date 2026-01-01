export type DisplayMode = 'table' | 'cards';

export interface UIPreferences {
  displayMode?: DisplayMode;
  activeTabs?: Record<string, string>; // page -> tab
  notificationsModalClosedByUser?: boolean;
}






