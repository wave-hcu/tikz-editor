import { createContext, useContext, useSyncExternalStore } from "react";
import { useSettingsStore } from "../settings/useSettingsStore";
import { getTranslator, resolveLocale, type Locale } from "./locale";

export const LocaleContext = createContext<Locale>("en");

function subscribeToLanguageChange(onChange: () => void) {
  window.addEventListener("languagechange", onChange);
  return () => { window.removeEventListener("languagechange", onChange); };
}

function systemLocale(): Locale {
  const browser: Partial<Navigator> = navigator;
  return resolveLocale("system", browser.languages?.length ? browser.languages : [browser.language ?? "en"]);
}

export function useEditorLocale(): Locale {
  const preference = useSettingsStore(s => s.settings.general.language);
  const system = useSyncExternalStore(subscribeToLanguageChange, systemLocale, () => "en" as const);
  return preference === "system" ? system : preference;
}

export function useTranslate() {
  return getTranslator(useContext(LocaleContext));
}
