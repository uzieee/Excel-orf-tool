import config from "@/config/config";
import logger from "@/utils/logger";

type TranslationKey = string;
type TranslationObject = { [key: string]: any };

class I18nService {
  private currentLanguage: string;
  private translations: Map<string, TranslationObject> = new Map();
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.currentLanguage = config.defaultLanguage;
  }

  async initialize(): Promise<void> {
    try {
      await this.loadLanguage(this.currentLanguage);
      logger.info(`Initialized i18n with language: ${this.currentLanguage}`);
    } catch (error) {
      logger.error("Failed to initialize i18n", error);
    }
  }

  async loadLanguage(language: string): Promise<void> {
    if (this.translations.has(language)) {
      return;
    }

    try {
      const translations = await import(`@/locales/${language}.json`);
      this.translations.set(language, translations.default || translations);
      logger.info(`Loaded language: ${language}`);
    } catch (error) {
      logger.error(`Failed to load language: ${language}`, error);
      throw new Error(`Language ${language} not found`);
    }
  }

  async setLanguage(language: string): Promise<void> {
    if (!config.supportedLanguages.includes(language)) {
      logger.warn(`Language ${language} not supported`);
      return;
    }

    if (!this.translations.has(language)) {
      await this.loadLanguage(language);
    }

    this.currentLanguage = language;
    this.notifyListeners();
    logger.info(`Language changed to: ${language}`);
  }

  getCurrentLanguage(): string {
    return this.currentLanguage;
  }

  getSupportedLanguages(): string[] {
    return config.supportedLanguages;
  }

  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }

  t(key: TranslationKey, params?: Record<string, string | number>): string {
    const translations = this.translations.get(this.currentLanguage);

    if (!translations) {
      logger.warn(
        `No translations loaded for language: ${this.currentLanguage}`
      );
      return key;
    }

    const keys = key.split(".");
    let value: any = translations;

    for (const k of keys) {
      if (value && typeof value === "object" && k in value) {
        value = value[k];
      } else {
        logger.warn(`Translation key not found: ${key}`);
        return key;
      }
    }

    if (typeof value !== "string") {
      logger.warn(`Translation value is not a string: ${key}`);
      return key;
    }

    if (params) {
      return value.replace(/\{(\w+)\}/g, (match, paramKey) => {
        return paramKey in params ? String(params[paramKey]) : match;
      });
    }

    return value;
  }
}

export default new I18nService();
