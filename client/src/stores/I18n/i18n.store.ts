import { makeAutoObservable } from 'mobx';
import i18n from '../../i18n/config';

export class I18nStore {
  currentLanguage: string = 'he';

  constructor() {
    makeAutoObservable(this);
    const savedLang = localStorage.getItem('language') || 'he';
    this.currentLanguage = savedLang;
    // Initialize i18n with saved language
    if (i18n.language !== savedLang) {
      i18n.changeLanguage(savedLang);
    }
    document.documentElement.setAttribute('lang', savedLang);
    document.documentElement.setAttribute('dir', savedLang === 'he' ? 'rtl' : 'ltr');
  }

  changeLanguage(lang: string) {
    this.currentLanguage = lang;
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
  }

  toggleLanguage() {
    const newLang = this.currentLanguage === 'he' ? 'en' : 'he';
    this.changeLanguage(newLang);
  }
}

export const i18nStore = new I18nStore();

