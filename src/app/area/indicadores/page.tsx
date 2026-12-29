import { T } from "@/components/language";
import Link from "next/link";
import { Suspense } from "react";
import Loading from "./loading";
import { redirect } from "next/navigation";
import { Panel, type Query } from "@/modules/identity/ui";
import { session } from "@/modules/identity/session";
import { allowedSections, filters, labels, report } from "@/modules/indicators/domain";
import { Dashboard } from "@/modules/indicators/dashboard";
const path = "/area/indicadores";
function Invalid() {
  return (
    <Panel signed title="Indicadores">
      <p role="alert">
        <T>
          Filtro inválido ou página indisponível. Confira as datas e o painel selecionado.
        </T>
      </p>
      <Link href={path}>
        <T>Usar últimos 30 dias</T>
      </Link>
    </Panel>
  );
}
export default async function Page({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  return (
    <Suspense key={JSON.stringify(query)} fallback={<Loading />}>
      <Indicators query={query} />
    </Suspense>
  );
}
async function Indicators({ query }: { query: Awaited<Query> }) {
  const { db, person } = await session();
  const allowed = allowedSections(person.role);
  if (!allowed.length) redirect("/area");
  const input = filters(query, allowed);
  if (!input.success) return <Invalid />;
  const { area, inicio, fim, pagina } = input.data;
  const { data, error } = await db.rpc("indicator_report", {
    section: area,
    first_day: inicio,
    last_day: fim,
    page_no: pagina,
  });
  if (error) throw Error("Indicadores indisponíveis");
  const r = report.parse(data);
  if (r.section !== area) throw Error("Painel inválido");
  if (pagina > 1 && !r.rows.length) return <Invalid />;
  const pages = "total" in r ? Math.ceil(r.total / 10) : 1;
  const url = (section: string, page = 1) =>
    path +
    "?" +
    new URLSearchParams({ area: section, inicio, fim, pagina: String(page) });
  return (
    <Panel signed title="Indicadores">
      {allowed.length > 1 ? (
        <nav className="flex flex-wrap gap-3" aria-label="Painéis">
          {allowed.map((s) => (
            <Link
              key={s}
              prefetch={false}
              aria-current={area === s ? "page" : undefined}
              href={url(s)}
              className={area === s ? "btn" : "outline-btn"}
            >
              {labels[s]}
            </Link>
          ))}
        </nav>
      ) : (
        <h2>{area === "educacao" ? "Meus cursos" : "Meu atendimento"}</h2>
      )}
      <form
        method="get"
        className="items-end rounded-xl bg-teal-50 p-4 sm:!grid-cols-[1fr_1fr_auto]"
      >
        <input type="hidden" name="area" value={area} />
        <label>
          <T>Data inicial</T>
          <input
            required
            type="date"
            name="inicio"
            defaultValue={inicio}
            key={"start" + inicio}
          />
        </label>
        <label>
          <T>Data final</T>
          <input required type="date" name="fim" defaultValue={fim} key={"end" + fim} />
        </label>
        <button>
          <T>Aplicar período</T>
        </button>
      </form>
      <p className="text-sm text-muted">
        <T>Datas inclusivas no horário de Brasília.</T>{" "}
        <Link href={path + "?area=" + area}>
          <T>Últimos 30 dias</T>
        </Link>
      </p>
      <Dashboard data={r} />
      {pages > 1 && (
        <nav aria-label="Páginas" className="flex flex-wrap justify-between gap-2">
          {pagina > 1 && (
            <Link href={url(area, pagina - 1)}>
              <T>Anterior</T>
            </Link>
          )}
          <span>
            <T>Página</T> {pagina} <T>de</T> {pages}
          </span>
          {pagina < pages && (
            <Link href={url(area, pagina + 1)}>
              <T>Próxima</T>
            </Link>
          )}
        </nav>
      )}
    </Panel>
  );
}
