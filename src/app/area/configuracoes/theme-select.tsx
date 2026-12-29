"use client";
import { T } from "@/components/language";
import { useEffect } from "react";
import type { Preferences } from "@/modules/identity/preferences";
export function ThemeSelect({ theme }: { theme: Preferences["theme"] }) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    return () => {
      root.dataset.theme = theme;
    };
  }, [theme]);
  return (
    <label>
      <T>Aparência</T>
      <select
        name="theme"
        defaultValue={theme}
        onChange={(e) => {
          document.documentElement.dataset.theme = e.target.value;
        }}
      >
        <option value="light">
          <T>Modo claro</T>
        </option>
        <option value="dark">
          <T>Modo escuro</T>
        </option>
        <option value="system">
          <T>Seguir o dispositivo</T>
        </option>
      </select>
    </label>
  );
}
