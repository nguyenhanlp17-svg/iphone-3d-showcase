'use client';

import { useCallback } from 'react';
import { APPLE_TECH_GLOSSES, DICTIONARY, type TranslationKey } from '@/i18n/dictionary';
import { useShowcaseStore } from '@/store/useShowcaseStore';
import type { BilingualText } from '@/types/iphone';

export function useTranslation() {
  const locale = useShowcaseStore((state) => state.locale);

  const t = useCallback(
    (key: TranslationKey): string => {
      return DICTIONARY[locale][key] ?? DICTIONARY.en[key];
    },
    [locale]
  );

  const localize = useCallback(
    (value: BilingualText): string => {
      return locale === 'vi' ? value.vi : value.en;
    },
    [locale]
  );

  const getAppleTermGloss = useCallback(
    (term: string): string | null => {
      const entry = APPLE_TECH_GLOSSES[term];
      if (!entry) return null;
      return locale === 'vi' ? entry.vi : entry.en;
    },
    [locale]
  );

  return {
    locale,
    t,
    localize,
    getAppleTermGloss,
  };
}
