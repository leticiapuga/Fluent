import { T } from "@/components/language";
import { notFound } from "next/navigation";
import { price, kinds, languages, levels } from "@/modules/catalog/domain";
import { findProduct } from "@/modules/catalog/repository";
import { Cover } from "@/modules/catalog/cards";
import { changeCart } from "@/modules/commerce/actions";
export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const item = await findProduct((await params).slug);
  if (!item) notFound();
  return (
    <article className="mt-8">
      <div className="mt-8 grid items-center gap-8 md:grid-cols-2 lg:gap-14">
        <Cover item={item} />
        <div>
          <p className="mb-4 font-semibold text-primary">
            <T>{kinds[item.kind]}</T> · <T>{languages[item.language]}</T> · {item.level}
          </p>
          <h1>{item.title}</h1>
          <p className="my-5 text-lg text-muted">{item.summary}</p>
          <strong className="text-3xl text-primary">{price(item)}</strong>
          <p className="mt-2">
            <T>Acesso por</T> {item.access_days} <T>dias</T>
          </p>
          <form className="mt-6" action={changeCart.bind(null, item.id, "add")}>
            <button className="btn">
              <T>Adicionar ao carrinho</T>
            </button>
          </form>
        </div>
      </div>
      <div className="section grid gap-9 border-t border-border pt-10 md:grid-cols-2">
        <section>
          <h2>
            <T>Sobre este</T> <T>{kinds[item.kind].toLowerCase()}</T>
          </h2>
          <p className="mt-5 text-lg leading-relaxed">{item.description}</p>
        </section>
        <dl className="rounded-2xl bg-white p-6">
          {[
            ["Idioma", languages[item.language]],
            ["Nível", levels[item.level]],
            ["Formato", item.kind === "curso" ? "Curso online" : "E-book em PDF"],
            ["Acesso", "dias"],
          ].map(([key, value]) => (
            <div
              className="flex flex-wrap justify-between gap-2 border-b border-border py-3 last:border-none"
              key={key}
            >
              <dt>
                <T>{key}</T>
              </dt>
              <dd className="font-semibold">
                {key === "Nível" && item.level + " · "}
                {key === "Acesso" && item.access_days + " "}
                <T>{value}</T>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
