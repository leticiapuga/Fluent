import { T } from "@/components/language";
import Link from "next/link";
import { redirect } from "next/navigation";
import { parseFilters, catalogUrl } from "@/modules/catalog/domain";
import { search } from "@/modules/catalog/repository";
import { FiltersForm } from "@/modules/catalog/filters";
import { ProductCard } from "@/modules/catalog/cards";
export const metadata = { title: "Catálogo | Fluent" };
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const result = await search(filters);
  const page = filters.pagina;
  if (!result || page > Math.max(1, result.pages)) redirect(catalogUrl(filters, 1));
  const { items, total, pages } = result;
  const url = catalogUrl(filters);
  const filtered = url !== "/catalogo";
  const start = Math.max(1, Math.min(pages - 4, page - 2));
  return (
    <>
      <h1 className="my-7">
        <T>Cursos e e-books</T>
      </h1>
      <div className="grid grid-cols-1 gap-7">
        <FiltersForm key={url} filters={filters} />
        <section>
          <h2 className="mb-5 text-lg" aria-live="polite">
            {total} <T>{total === 1 ? "produto" : "produtos"}</T>
            {filters.q && (
              <span className="break-all">
                {" "}
                <T>para “</T>
                {filters.q}”
              </span>
            )}
          </h2>
          {items.length ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <ProductCard
                  key={p.slug}
                  item={p}
                  query={url.slice("/catalogo".length)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white p-8">
              <h3 className="text-2xl">
                <T>
                  {filtered
                    ? "Nenhum resultado encontrado"
                    : "Ainda não há produtos disponíveis"}
                </T>
              </h3>
              {filtered && (
                <>
                  <p className="my-4">
                    <T>Experimente outras palavras ou remova um dos filtros.</T>
                  </p>
                  <Link href="/catalogo" className="btn">
                    <T>Ver todos os produtos</T>
                  </Link>
                </>
              )}
            </div>
          )}
          {pages > 1 && (
            <nav
              aria-label="Paginação"
              className="mt-9 flex flex-wrap items-center justify-center gap-3 font-semibold text-primary"
            >
              {page > 1 && (
                <Link href={catalogUrl(filters, page - 1)}>
                  <T>Anterior</T>
                </Link>
              )}
              {Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).map(
                (n) => (
                  <Link
                    key={n}
                    aria-label={"Página " + n}
                    aria-current={page === n ? "page" : undefined}
                    href={catalogUrl(filters, n)}
                    className="grid size-11 place-items-center rounded-xl aria-[current=page]:bg-primary aria-[current=page]:text-white"
                  >
                    {n}
                  </Link>
                ),
              )}
              {page < pages && (
                <Link href={catalogUrl(filters, page + 1)}>
                  <T>Próxima</T>
                </Link>
              )}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
