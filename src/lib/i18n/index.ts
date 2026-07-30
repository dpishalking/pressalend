import { ru, type TranslationKey } from "@/lib/i18n/ru";

export type Locale = "ru" | "en" | "es" | "de" | "it";
type Dictionary = Record<TranslationKey, string>;

const dictionaries: Record<Locale, Dictionary> = {
  ru,
  en: ru,
  es: ru,
  de: ru,
  it: ru,
};

export function t(key: TranslationKey, locale: Locale = "ru"): string {
  return dictionaries[locale][key] ?? dictionaries.ru[key];
}

export { ru };
