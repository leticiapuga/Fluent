"use client";
import { createContext, useContext } from "react";
import type { Preferences } from "@/modules/identity/preferences";
import { translations } from "./translations";

type Language = Preferences["language"];
const LanguageContext = createContext<Language>("pt-BR");
export function LanguageProvider({
  language,
  children,
}: {
  language: Language;
  children: React.ReactNode;
}) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}
export function useTranslate() {
  const lang = useContext(LanguageContext);
  return (source: string) => {
    if (lang === "pt-BR" || !Object.hasOwn(translations, source)) return source;
    return translations[source][lang === "en" ? 0 : 1];
  };
}
export function T({ children }: { children: string }) {
  const t = useTranslate();
  return t(children);
}
