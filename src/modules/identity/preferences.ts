import { z } from "zod";
export const settings = z.object({
  theme: z.enum(["light", "dark", "system"]),
  language: z.enum(["pt-BR", "en", "es"]),
});
export type Preferences = z.infer<typeof settings>;
export function preferences(cookies: {
  get: (key: string) => { value: string } | undefined;
}): Preferences {
  const result = settings.safeParse({
    theme: cookies.get("fluent-theme")?.value,
    language: cookies.get("fluent-language")?.value,
  });
  return result.success ? result.data : { theme: "light", language: "pt-BR" };
}
