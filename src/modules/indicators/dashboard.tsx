import { T } from "@/components/language";
import { categories } from "@/modules/support/domain";
import { kinds } from "@/modules/automation/domain";
import { duration, metrics, percent, type Report } from "./domain";

const titles = {
  comercial: "Produtos mais vendidos",
  educacao: "Progresso por curso",
  atendimento: "Resolução e satisfação por categoria",
  automacoes: "Desempenho por automação",
};
function breakdown(r: Report) {
  switch (r.section) {
    case "comercial":
      return r.rows.map((i) => ({
        label: i.pos + ". " + i.title,
        caption: i.units + (i.units === 1 ? " item" : " itens"),
        value: i.units / r.units,
      }));
    case "educacao":
      return r.rows.map((i) => ({
        label: i.title,
        caption:
          percent(i.points, i.enrolled) +
          " de progresso · " +
          i.finished +
          " de " +
          i.enrolled +
          " matrículas concluídas",
        value: i.points / i.enrolled,
      }));
    case "atendimento":
      return r.rows.map((i) => ({
        label: categories[i.category],
        caption:
          i.resolved +
          " resolvidos · Média " +
          duration(i.seconds, i.resolved) +
          " · CSAT " +
          percent(i.positive, i.ratings) +
          " (" +
          i.ratings +
          " avaliações)",
        value: i.ratings ? i.positive / i.ratings : null,
      }));
    case "automacoes":
      return r.rows.map((i) => ({
        label: kinds[i.kind],
        caption:
          i.success +
          " de " +
          i.runs +
          " com sucesso · " +
          percent(i.success, i.runs) +
          (i.eligible ? " · Fallback " + percent(i.fallbacks, i.eligible) : ""),
        value: i.success / i.runs,
      }));
  }
}
const legends = {
  comercial: "Participação no total de itens vendidos",
  educacao: "Progresso médio",
  atendimento: "CSAT",
  automacoes: "Taxa de sucesso",
};
export function Dashboard({ data }: { data: Report }) {
  if (!data.rows.length)
    return (
      <p role="status" className="rounded-xl bg-teal-50 p-5">
        <T>Não há dados elegíveis neste período. Experimente outras datas.</T>
      </p>
    );
  return (
    <>
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        {metrics(data).map(([name, value, detail], i) => (
          <div
            key={name}
            className={
              "grid min-w-0 content-start gap-2 rounded-2xl p-5 " +
              (i === 0 ? "bg-deep text-white" : "border border-border bg-background")
            }
          >
            <dt className="font-semibold">{name}</dt>
            <dd
              className={
                "break-words font-display text-3xl font-bold " +
                (i === 0 ? "text-lime" : "text-deep")
              }
            >
              {value}
            </dd>
            <dd className="text-sm">{detail}</dd>
          </div>
        ))}
      </dl>
      <section className="grid min-w-0 gap-3">
        <h2>{titles[data.section]}</h2>
        <p className="text-sm text-muted">
          <T>Barras indicam</T> {legends[data.section].toLowerCase()}
          <T>. O traço (—) indica ausência de base para o cálculo.</T>
        </p>
        <ul className="grid min-w-0 gap-4">
          {breakdown(data).map((row, i) => (
            <li key={i} className="grid min-w-0 gap-1">
              <strong className="break-words">{row.label}</strong>
              <span className="text-sm">{row.caption}</span>
              {row.value !== null && (
                <div
                  aria-hidden="true"
                  className="mt-1 h-2 overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: 100 * row.value + "%" }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
