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
      <p className="mt-6 text-sm">
        <Link className="text-primary underline underline-offset-4" href="/">
          Início
        </Link>{" "}
        / Catálogo
      </p>
      <h1 className="my-7">Cursos e e-books</h1>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <FiltersForm key={url} filters={filters} />
        <section>
          <h2 className="mb-5 text-lg" aria-live="polite">
            {total} {total === 1 ? "produto" : "produtos"}
            {filters.q && <span className="break-all"> para “{filters.q}”</span>}
          </h2>
          {items.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                {filtered
                  ? "Nenhum resultado encontrado"
                  : "Ainda não há produtos disponíveis"}
              </h3>
              {filtered && (
                <>
                  <p className="my-4">
                    Experimente outras palavras ou remova um dos filtros.
                  </p>
                  <Link href="/catalogo" className="btn">
                    Ver todos os produtos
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
              {page > 1 && <Link href={catalogUrl(filters, page - 1)}>Anterior</Link>}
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
              {page < pages && <Link href={catalogUrl(filters, page + 1)}>Próxima</Link>}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
