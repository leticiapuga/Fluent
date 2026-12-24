import { z } from "zod";
export const languages = { ingles: "Inglês", espanhol: "Espanhol" };
export const kinds = { curso: "Curso", ebook: "E-book" };
export const levels = {
  A1: "Iniciante",
  A2: "Básico",
  B1: "Intermediário",
  B2: "Intermediário superior",
  C1: "Avançado",
  C2: "Proficiente",
};
export const sorts = {
  relevancia: "Relevância",
  menor: "Menor preço",
  maior: "Maior preço",
};
export const pageSize = 12;
export const product = z.object({
  id: z.uuid(),
  cover_file: z.uuid().nullable(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  description: z.string(),
  cover: z.number().int().min(0).max(11),
  price_cents: z.number().int().positive(),
  access_days: z.number().int().positive(),
  language: z.enum(["ingles", "espanhol"]),
  level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  kind: z.enum(["curso", "ebook"]),
});
export type Product = z.infer<typeof product>;
export function price(p: Product) {
  return (p.price_cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
type Query = Record<string, string | string[] | undefined>;
function choices(options: Record<string, string>, input: Query[string]) {
  const values = Array.isArray(input) ? input : [input];
  return Object.keys(options).filter((key) => values.includes(key));
}
export function parseFilters(q: Query) {
  return {
    q: z.string().trim().max(100).catch("").parse(q.q),
    idioma: choices(languages, q.idioma),
    tipo: choices(kinds, q.tipo),
    nivel: choices(levels, q.nivel),
    ordem: z.enum(["relevancia", "menor", "maior"]).catch("relevancia").parse(q.ordem),
    pagina: z.coerce.number().int().min(1).max(100000).catch(1).parse(q.pagina),
  };
}
export type Filters = ReturnType<typeof parseFilters>;
export function catalogUrl(filters: Filters, page = filters.pagina) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const key of ["idioma", "tipo", "nivel"] as const)
    for (const value of filters[key]) params.append(key, value);
  if (filters.ordem !== "relevancia") params.set("ordem", filters.ordem);
  if (page > 1) params.set("pagina", String(page));
  return "/catalogo" + (params.size ? "?" + params : "");
}
