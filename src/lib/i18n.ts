import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translation files
import enTranslations from '../locales/en.json';
import ptBRTranslations from '../locales/pt-BR.json';

// Storage key for language preference
const LANGUAGE_STORAGE_KEY = 'app-language';

// Get saved language from localStorage, fallback to default
const getSavedLanguage = (): string => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'pt-BR';
  }
  return 'pt-BR';
};

// Save language to localStorage
export const saveLanguagePreference = (language: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }
};

const resources = {
  en: {
    translation: enTranslations,
  },
  'pt-BR': {
    translation: ptBRTranslations,
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: getSavedLanguage(), // Use saved language or default
    fallbackLng: 'en',
    
    interpolation: {
      escapeValue: false, // react already does escaping
    },
    
    react: {
      useSuspense: false,
    },
  });

export default i18n;