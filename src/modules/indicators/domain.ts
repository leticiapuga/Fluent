import { z } from "zod";
import { category } from "@/modules/support/domain";
import { kind } from "@/modules/automation/domain";
import { money } from "@/modules/commerce/domain";
export const labels = {
  comercial: "Comercial",
  educacao: "Educação",
  atendimento: "Atendimento",
  automacoes: "Automações",
};
const sections = z.enum(["comercial", "educacao", "atendimento", "automacoes"]);
export type Section = z.infer<typeof sections>;
export function allowedSections(role: string): Section[] {
  switch (role) {
    case "administrador":
      return sections.options;
    case "professor":
      return ["educacao"];
    case "atendente":
      return ["atendimento"];
    default:
      return [];
  }
}
const day = z.iso.date().refine((d) => !d.startsWith("0000"));
export function filters(
  q: Record<string, unknown>,
  allowed: Section[],
  now = new Date(),
) {
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    now,
  );
  const start = new Date(date + "T00:00:00Z");
  start.setUTCDate(start.getUTCDate() - 29);
  return z
    .object({
      area: sections.refine((v) => allowed.includes(v)),
      inicio: day,
      fim: day,
      pagina: z
        .string()
        .regex(/^[1-9]\d{0,8}$/)
        .transform(Number),
    })
    .refine(
      (v) =>
        v.inicio <= v.fim &&
        (v.pagina === 1 || ["comercial", "educacao"].includes(v.area)),
    )
    .safeParse({
      area: q.area ?? allowed[0],
      inicio: q.inicio ?? start.toISOString().slice(0, 10),
      fim: q.fim ?? date,
      pagina: q.pagina ?? "1",
    });
}
const n = z.int().nonnegative();
const position = { pos: n, title: z.string() };
const education = { enrolled: n, finished: n, points: z.number().nonnegative() };
const support = {
  resolved: n,
  seconds: z.number().nonnegative(),
  ratings: n,
  positive: n,
};
const execution = { runs: n, success: n, eligible: n, fallbacks: n };
export const report = z.discriminatedUnion("section", [
  z.object({
    section: z.literal("comercial"),
    orders: n,
    cents: n,
    units: n,
    total: n,
    rows: z.array(z.object({ ...position, units: n })),
  }),
  z.object({
    section: z.literal("educacao"),
    ...education,
    total: n,
    rows: z.array(z.object({ ...position, ...education })),
  }),
  z.object({
    section: z.literal("atendimento"),
    ...support,
    rows: z.array(z.object({ category, ...support })),
  }),
  z.object({
    section: z.literal("automacoes"),
    ...execution,
    rows: z.array(z.object({ kind, ...execution })),
  }),
]);
export type Report = z.infer<typeof report>;
export const percent = (a: number, b: number) =>
  b
    ? new Intl.NumberFormat("pt-BR", {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(a / b)
    : "—";
export function duration(seconds: number, count: number) {
  if (!count) return "—";
  const s = Math.round(seconds / count);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export function metrics(r: Report): [string, string, string][] {
  switch (r.section) {
    case "comercial":
      return [
        ["Receita", money(r.cents), "Pagamentos de teste aprovados"],
        [
          "Ticket médio",
          r.orders ? money(Math.round(r.cents / r.orders)) : "—",
          "Receita por pedido pago",
        ],
        ["Pedidos pagos", String(r.orders), "Por data de pagamento"],
        ["Itens vendidos", String(r.units), "Inclui renovações"],
      ];
    case "educacao":
      return [
        [
          "Progresso médio",
          percent(r.points, r.enrolled),
          "Média dos progressos individuais",
        ],
        [
          "Taxa de conclusão",
          percent(r.finished, r.enrolled),
          "Matrículas com todas as aulas concluídas",
        ],
        [
          "Matrículas elegíveis",
          String(r.enrolled),
          "Acesso vigente em algum dia do período",
        ],
        ["Concluídas", String(r.finished), "Até o fim do período"],
      ];
    case "atendimento":
      return [
        ["Resolução média", duration(r.seconds, r.resolved), "Horas, minutos e segundos"],
        ["CSAT", percent(r.positive, r.ratings), "Notas 4 ou 5 entre as avaliações"],
        ["Chamados resolvidos", String(r.resolved), "Por data de resolução"],
        ["Avaliações", String(r.ratings), "Por data de avaliação"],
      ];
    case "automacoes":
      return [
        [
          "Taxa de sucesso",
          percent(r.success, r.runs),
          "Execuções concluídas entre as finalizadas",
        ],
        [
          "Taxa de fallback",
          percent(r.fallbacks, r.eligible),
          "Retornos ao nativo entre execuções elegíveis",
        ],
        ["Finalizadas", String(r.runs), "Sucesso ou falha definitiva"],
        [
          "Elegíveis para fallback",
          String(r.eligible),
          "Distribuição, atraso e avaliação",
        ],
      ];
  }
}
