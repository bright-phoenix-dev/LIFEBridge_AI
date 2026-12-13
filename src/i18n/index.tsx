import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../schemas/incidentInput.js';
import { en, type TranslationDict } from './en.js';
import { hi } from './hi.js';

const DICTS: Record<Language, TranslationDict> = { en, hi };

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const HINGLISH_MARKERS = new Set([
  'hai',
  'hain',
  'nahi',
  'nahin',
  'kya',
  'bahut',
  'pani',
  'paani',
  'aag',
  'madad',
  'bachao',
  'log',
  'fase',
  'fanse',
  'yahan',
  'wahan',
  'jaldi',
  'karo',
  'hua',
  'hui',
  'raha',
  'rahi',
  'mera',
  'meri',
  'ghar',
]);

/**
 * Detects whether user text should be answered in Hindi or English.
 * Devanagari script or 2+ common Hinglish tokens select Hindi; otherwise
 * falls back to the active UI language (or English if purely English text).
 */
export function detectResponseLanguage(text: string, uiLanguage: Language): Language {
  const trimmed = text.trim();
  if (!trimmed) return uiLanguage;
  if (DEVANAGARI_REGEX.test(trimmed)) return 'hi';

  const words = trimmed
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  let hinglishHits = 0;
  for (const word of words) {
    if (HINGLISH_MARKERS.has(word)) hinglishHits += 1;
    if (hinglishHits >= 2) return 'hi';
  }
  return 'en';
}

/** Replaces `{key}` placeholders in a translated string. */
export function formatMessage(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}

interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** Provides English/Hindi translations and syncs `<html lang>`. */
export function I18nProvider({
  initialLanguage = 'en',
  children,
}: {
  initialLanguage?: Language;
  children: ReactNode;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage: () => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en')),
      t: DICTS[language],
    }),
    [language],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Hook to access the current language, toggle, and translated strings. */
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
