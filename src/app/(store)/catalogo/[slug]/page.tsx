import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  catalogUrl,
  parseFilters,
  price,
  kinds,
  languages,
  levels,
} from "@/modules/catalog/domain";
import { findProduct } from "@/modules/catalog/repository";
import { Cover } from "@/modules/catalog/cards";
import { changeCart } from "@/modules/commerce/actions";
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const item = await findProduct((await params).slug);
  if (!item) notFound();
  const back = catalogUrl(parseFilters(await searchParams));
  return (
    <article className="mt-8">
      <Link href={back} className="more">
        <ArrowLeft size={18} aria-hidden /> Voltar ao catálogo
      </Link>
      <div className="mt-8 grid items-center gap-8 md:grid-cols-2 lg:gap-14">
        <Cover item={item} />
        <div>
          <p className="mb-4 font-semibold text-primary">
            {kinds[item.kind]} · {languages[item.language]} · {item.level}
          </p>
          <h1>{item.title}</h1>
          <p className="my-5 text-lg text-muted">{item.summary}</p>
          <strong className="text-3xl text-primary">{price(item)}</strong>
          <p className="mt-2">Acesso por {item.access_days} dias</p>
          <form className="mt-6" action={changeCart.bind(null, item.id, "add")}>
            <button className="btn">Adicionar ao carrinho</button>
          </form>
        </div>
      </div>
      <div className="section grid gap-9 border-t border-border pt-10 md:grid-cols-2">
        <section>
          <h2>Sobre este {kinds[item.kind].toLowerCase()}</h2>
          <p className="mt-5 text-lg leading-relaxed">{item.description}</p>
        </section>
        <dl className="rounded-2xl bg-white p-6">
          {[
            ["Idioma", languages[item.language]],
            ["Nível", item.level + " · " + levels[item.level]],
            ["Formato", item.kind === "curso" ? "Curso online" : "E-book em PDF"],
            ["Acesso", item.access_days + " dias"],
          ].map(([key, value]) => (
            <div
              className="flex flex-wrap justify-between gap-2 border-b border-border py-3 last:border-none"
              key={key}
            >
              <dt>{key}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
