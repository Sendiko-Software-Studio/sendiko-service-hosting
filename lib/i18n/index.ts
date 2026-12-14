import { enDictionary } from "./en";
import { idDictionary } from "./id";
import type { Locale } from "./config";
import type { Dictionary } from "./types";

export { locales, defaultLocale, hasLocale, type Locale } from "./config";
export type { Dictionary, StackCategoryKey, DemoKey } from "./types";

const dictionaries: Record<Locale, Dictionary> = {
  id: idDictionary,
  en: enDictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
