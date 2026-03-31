import {
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  STAGE_TITLE_BASE_TRANSLATIONS,
  STATIC_TEXT_TRANSLATIONS,
  TEMPLATE_PACKS,
  type LanguageCode
} from './data/i18n';

const LANGUAGE_STORAGE_KEY = 'layer-sweep-language-v1';

function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? ''));
}

function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') {
    return 'ko';
  }

  const locale = `${navigator.language ?? ''}`.toLowerCase();
  if (locale.startsWith('ja')) {
    return 'ja';
  }
  if (locale.startsWith('en')) {
    return 'en';
  }
  return 'ko';
}

export { LANGUAGE_CODES, type LanguageCode } from './data/i18n';

export class LocalizationManager {
  private language: LanguageCode;

  constructor() {
    this.language = this.readStoredLanguage() ?? detectBrowserLanguage();
  }

  getLanguage(): LanguageCode {
    return this.language;
  }

  setLanguage(language: LanguageCode): void {
    this.language = language;
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore persistence failures.
    }
  }

  getLanguageLabel(code: LanguageCode, displayLanguage = this.language): string {
    return LANGUAGE_LABELS[displayLanguage][code];
  }

  format(key: keyof typeof TEMPLATE_PACKS.en, params: Record<string, string | number>): string {
    const template = TEMPLATE_PACKS[this.language][key] ?? TEMPLATE_PACKS.en[key];
    return interpolate(template, params);
  }

  localize(source: string): string {
    if (this.language === 'en') {
      return source;
    }

    const translations = STATIC_TEXT_TRANSLATIONS[this.language] as Record<string, string>;
    const staticMatch = translations[source];
    if (staticMatch) {
      return staticMatch;
    }

    const stageTitle = this.localizeStageTitle(source);
    if (stageTitle !== source) {
      return stageTitle;
    }

    return source;
  }

  private localizeStageTitle(source: string): string {
    if (this.language === 'en') {
      return source;
    }

    const match = source.match(/^(.*?)(?:\s+(I|II|III|IV))?$/);
    if (!match) {
      return source;
    }

    const base = match[1];
    const numeral = match[2] ?? '';
    const titleTranslations = STAGE_TITLE_BASE_TRANSLATIONS[this.language] as Record<string, string>;
    const translatedBase = titleTranslations[base];
    if (!translatedBase) {
      return source;
    }

    return numeral ? `${translatedBase} ${numeral}` : translatedBase;
  }

  private readStoredLanguage(): LanguageCode | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return LANGUAGE_CODES.includes(raw as LanguageCode) ? raw as LanguageCode : null;
    } catch {
      return null;
    }
  }
}
