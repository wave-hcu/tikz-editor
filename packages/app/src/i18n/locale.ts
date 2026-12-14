import { japanese } from "./ja";

export type Locale = "en" | "ja";
export type LanguagePreference = Locale | "system";

export function resolveLocale(preference: LanguagePreference, languages: readonly string[]): Locale {
  if (preference !== "system") return preference;
  for (const language of languages) {
    const base = language.toLowerCase().split("-")[0];
    if (base === "ja" || base === "en") return base;
  }
  return "en";
}

type Values = Readonly<Record<string, string | number>>;

function format(message: string, values?: Values): string {
  return values ? message.replace(/\{(\w+)\}/gu, (match, key: string) => String(values[key] ?? match)) : message;
}

function translateJapanese(message: string, values?: Values): string {
  const translated = Object.hasOwn(japanese, message) ? japanese[message] : undefined;
  return format(translated ?? message, values);
}

export function getTranslator(locale: Locale): typeof format {
  return locale === "ja" ? translateJapanese : format;
}
