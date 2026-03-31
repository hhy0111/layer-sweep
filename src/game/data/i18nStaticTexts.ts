import { STATIC_CONTENT_TRANSLATIONS } from './i18nStaticTextsContent';
import { STATIC_UI_TRANSLATIONS } from './i18nStaticTextsUi';

export const STATIC_TEXT_TRANSLATIONS = {
  ko: {
    ...STATIC_UI_TRANSLATIONS.ko,
    ...STATIC_CONTENT_TRANSLATIONS.ko
  },
  ja: {
    ...STATIC_UI_TRANSLATIONS.ja,
    ...STATIC_CONTENT_TRANSLATIONS.ja
  }
} as const;
