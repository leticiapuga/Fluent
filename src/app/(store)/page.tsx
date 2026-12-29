import { T } from "@/components/language";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { HeroArt } from "@/components/ui/hero-art";
import { featured } from "@/modules/catalog/repository";
import { ProductCard } from "@/modules/catalog/cards";
import { Skeleton } from "@/components/ui/skeleton";
async function Highlights() {
  const items = await featured();
  if (!items)
    return (
      <p role="status">
        <T>Não foi possível carregar os destaques.</T>{" "}
        <Link className="more" href="/catalogo">
          <T>Abrir catálogo</T>
        </Link>
      </p>
    );
  if (!items.length)
    return (
      <p>
        <T>Em breve teremos novos destaques.</T>
      </p>
    );
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {items.map((p) => (
        <ProductCard key={p.slug} item={p} />
      ))}
    </div>
  );
}
export default function Home() {
  return (
    <>
      <section className="grid items-center gap-8 pt-7 md:grid-cols-[1.05fr_1fr] md:gap-2 md:pt-3">
        <div>
          <h1 className="text-[clamp(2rem,9.9vw,4.25rem)] leading-[1.07] tracking-[-0.055em] md:text-[clamp(2rem,4.95vw,4.25rem)]">
            <T>Outro idioma,</T>
            <br />
            <span className="text-primary">
              <T>novas conversas.</T>
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed lg:text-2xl">
            <T>Cursos e e-books de inglês e espanhol para estudar no seu ritmo.</T>
          </p>
          <Link className="btn mt-7 w-full sm:w-auto sm:px-7 sm:py-4" href="/catalogo">
            <T>Explorar catálogo</T> <ArrowRight aria-hidden size={20} />
          </Link>
        </div>
        <HeroArt />
      </section>
      <section className="mt-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2>
            <T>Em destaque</T>
          </h2>
        </div>
        <Suspense fallback={<Skeleton />}>
          <Highlights />
        </Suspense>
      </section>
      <section className="section">
        <h2>
          <T>Explore por idioma</T>
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {[
            ["ingles", "Inglês", "Hello!"],
            ["espanhol", "Espanhol", "¡Hola!"],
          ].map(([value, title, greeting], i) => (
            <Link
              key={value}
              href={"/catalogo?idioma=" + value}
              className={
                "flex items-center justify-between rounded-3xl p-7 transition-colors duration-200 ease-in-out hover:no-underline md:p-10 " +
                (i ? "bg-coral hover:bg-[#ff7048]" : "bg-lime hover:bg-[#d0ec42]")
              }
            >
              <span>
                <span aria-hidden className="text-lg">
                  {greeting}
                </span>
                <strong className="mt-2 block text-3xl">
                  <T>{title}</T>
                </strong>
              </span>
              <ArrowUpRight size={34} aria-hidden />
            </Link>
          ))}
        </div>
      </section>
      <section className="section" id="como">
        <h2>
          <T>Como funciona</T>
        </h2>
        <ol className="mt-8 grid gap-7 md:grid-cols-3">
          {[
            [
              "Escolha seu material",
              "Compare cursos e e-books por idioma, nível e prazo de acesso.",
            ],
            [
              "Crie sua conta",
              "Cadastre seu nome e e-mail para entrar na área do aluno.",
            ],
            [
              "Estude no seu ritmo",
              "Organize sua rotina de estudos de acordo com o tempo que você tem.",
            ],
          ].map(([title, copy], i) => (
            <li key={title} className="border-t border-teal-700 pt-5">
              <span className="font-semibold text-primary">0{i + 1}</span>
              <h3 className="my-2 text-xl">
                <T>{title}</T>
              </h3>
              <p className="text-muted">
                <T>{copy}</T>
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section
        id="sobre"
        className="section grid gap-8 rounded-3xl bg-foreground p-7 text-white md:p-14"
      >
        <div>
          <h2>
            <T>Sobre o Fluent</T>
          </h2>
          <p className="mt-5 max-w-3xl leading-relaxed">
            <T>
              Uma escola de inglês e espanhol para as conversas da vida real. Da primeira
              viagem a uma apresentação no trabalho, nossos materiais partem de situações
              que você pode encontrar amanhã.
            </T>
          </p>
        </div>
      </section>
    </>
  );
}
