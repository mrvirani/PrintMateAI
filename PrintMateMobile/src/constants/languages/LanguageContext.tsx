import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { AppTranslations } from './types';
import { EN_STRINGS } from './en';
import { HI_STRINGS } from './hi';
import { GU_STRINGS } from './gu';
import { storage } from '../../utils/storage';

export type SupportedLanguage = 'en' | 'hi' | 'gu';

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: AppTranslations;
  availableLanguages: Array<{ code: SupportedLanguage; label: string; nativeLabel: string }>;
}

const DICTIONARIES: Record<SupportedLanguage, AppTranslations> = {
  en: EN_STRINGS,
  hi: HI_STRINGS,
  gu: GU_STRINGS,
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode; initialLanguage?: SupportedLanguage }> = ({
  children,
  initialLanguage = 'en',
}) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(initialLanguage);

  useEffect(() => {
    storage.getItem('@printmate:language').then((saved) => {
      if (saved && (saved === 'en' || saved === 'hi' || saved === 'gu')) {
        setLanguageState(saved as SupportedLanguage);
      }
    });
  }, []);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    storage.setItem('@printmate:language', lang);
  };

  const t = useMemo(() => {
    return DICTIONARIES[language] || EN_STRINGS;
  }, [language]);

  const availableLanguages = useMemo(
    () => [
      { code: 'en' as SupportedLanguage, label: 'English', nativeLabel: 'English (US/UK)' },
      { code: 'hi' as SupportedLanguage, label: 'Hindi', nativeLabel: 'हिंदी (Hindi)' },
      { code: 'gu' as SupportedLanguage, label: 'Gujarati', nativeLabel: 'ગુજરાતી (Gujarati)' },
    ],
    []
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage: setLanguageState,
      t,
      availableLanguages,
    }),
    [language, t, availableLanguages]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

// Convenient shorthand hook to directly get `t` translations
export const useTranslation = (): AppTranslations => {
  return useLanguage().t;
};

