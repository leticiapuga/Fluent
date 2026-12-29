import { T } from "@/components/language";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./globals.css";
import { cookies } from "next/headers";
import { preferences } from "@/modules/identity/preferences";
import { Navigation } from "@/components/navigation";
import { navigationRole } from "@/modules/identity/session";
import { LanguageProvider } from "@/components/language";
import { Suspense } from "react";
export const metadata = { title: "Fluent | Escola de idiomas" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const prefs = preferences(await cookies());
  const role = await navigationRole();
  return (
    <html lang={prefs.language} data-theme={prefs.theme}>
      <body className={role ? "lg:pl-64" : undefined}>
        <LanguageProvider language={prefs.language}>
          <a className="sr-only focus:not-sr-only" href="#conteudo">
            <T>Pular para o conteúdo</T>
          </a>
          <Suspense fallback={null}>
            <Navigation role={role} />
          </Suspense>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
