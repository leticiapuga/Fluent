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
        Não foi possível carregar os destaques.{" "}
        <Link className="more" href="/catalogo">
          Abrir catálogo
        </Link>
      </p>
    );
  if (!items.length) return <p>Em breve teremos novos destaques.</p>;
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
            Outro idioma,
            <br />
            <span className="text-primary">novas conversas.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed lg:text-2xl">
            Cursos e e-books de inglês e espanhol para estudar no seu ritmo.
          </p>
          <Link className="btn mt-7 w-full sm:w-auto sm:px-7 sm:py-4" href="/catalogo">
            Explorar catálogo <ArrowRight aria-hidden size={20} />
          </Link>
        </div>
        <HeroArt />
      </section>
      <section className="mt-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2>Em destaque</h2>
          <Link className="more" href="/catalogo">
            Ver catálogo <ArrowRight aria-hidden size={19} />
          </Link>
        </div>
        <Suspense fallback={<Skeleton />}>
          <Highlights />
        </Suspense>
      </section>
      <section className="section">
        <h2>Explore por idioma</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {[
            ["ingles", "Inglês", "Hello!"],
            ["espanhol", "Espanhol", "¡Hola!"],
          ].map(([value, title, greeting], i) => (
            <Link
              key={value}
              href={"/catalogo?idioma=" + value}
              className={
                "flex items-center justify-between rounded-3xl p-7 md:p-10 " +
                (i ? "bg-coral" : "bg-lime")
              }
            >
              <span>
                <span aria-hidden className="text-lg">
                  {greeting}
                </span>
                <strong className="mt-2 block text-3xl">{title}</strong>
              </span>
              <ArrowUpRight size={34} aria-hidden />
            </Link>
          ))}
        </div>
      </section>
      <section className="section" id="como">
        <h2>Como funciona</h2>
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
              <h3 className="my-2 text-xl">{title}</h3>
              <p className="text-muted">{copy}</p>
            </li>
          ))}
        </ol>
      </section>
      <section
        id="sobre"
        className="section grid gap-8 rounded-3xl bg-foreground p-7 text-white md:grid-cols-2 md:p-14"
      >
        <div>
          <h2>Sobre o Fluent</h2>
          <p className="mt-5 max-w-md leading-relaxed">
            Uma escola de inglês e espanhol para as conversas da vida real. Da primeira
            viagem a uma apresentação no trabalho, nossos materiais partem de situações
            que você pode encontrar amanhã.
          </p>
        </div>
        <div>
          <h2>Qual será sua próxima conversa?</h2>
          <Link
            className="btn mt-6 bg-lime text-foreground hover:bg-white"
            href="/catalogo"
          >
            Ver cursos e e-books <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
