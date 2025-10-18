import { useTranslation as useReactI18nextTranslation } from 'react-i18next';
import { saveLanguagePreference } from '@/lib/i18n';

// Custom hook to provide type-safe translations
export const useTranslation = (namespace?: string) => {
  const { t, i18n } = useReactI18nextTranslation(namespace);
  
  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    saveLanguagePreference(lng); // Save to localStorage
  };
  
  const currentLanguage = i18n.language;
  
  return {
    t,
    changeLanguage,
    currentLanguage,
    isLoading: !i18n.isInitialized,
  };
};