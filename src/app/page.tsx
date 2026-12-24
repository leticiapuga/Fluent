import { Card } from "@/components/ui/card";
import Link from "next/link";
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <Card className="w-full max-w-lg p-8 sm:p-12">
        <p className="text-sm font-medium text-teal-800">Escola de idiomas</p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight">Fluent</h1>
        <p className="mt-5 text-slate-600">
          Estamos preparando nossos cursos de inglês e espanhol.
        </p>
        <nav className="identity mt-6 flex flex-wrap gap-6">
          <Link href="/entrar">Entrar</Link>
          <Link href="/cadastro">Criar conta</Link>
        </nav>
      </Card>
    </main>
  );
}
