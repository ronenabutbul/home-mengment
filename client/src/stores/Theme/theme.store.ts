import { makeAutoObservable } from 'mobx';

export type ThemeMode = 'light' | 'dark';

export class ThemeStore {
  mode: ThemeMode = 'light';
  language: string = 'he';

  constructor() {
    makeAutoObservable(this);
    this.loadPreferences();
  }

  loadPreferences() {
    const savedTheme = localStorage.getItem('theme') as ThemeMode;
    const savedLang = localStorage.getItem('language');
    
    if (savedTheme) {
      this.mode = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      this.mode = 'dark';
    }

    if (savedLang) {
      this.language = savedLang;
    }
  }

  setMode(mode: ThemeMode) {
    this.mode = mode;
    localStorage.setItem('theme', mode);
    document.documentElement.setAttribute('data-theme', mode);
  }

  toggleMode() {
    this.setMode(this.mode === 'light' ? 'dark' : 'light');
  }

  setLanguage(lang: string) {
    this.language = lang;
    localStorage.setItem('language', lang);
    // i18n change will be handled by the i18n store or directly
  }
}

export const themeStore = new ThemeStore();











