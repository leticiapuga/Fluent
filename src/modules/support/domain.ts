import { z } from "zod";
export const categories = {
  pagamentos: "Pagamentos",
  acesso: "Acesso aos produtos",
  tecnico: "Problemas técnicos",
  conteudo: "Conteúdo educacional",
  outros: "Outros",
};
export const states = {
  aberto: "Aberto",
  andamento: "Em andamento",
  aguardando: "Aguardando aluno",
  resolvido: "Resolvido",
};
export const priorities = { alta: "Alta", media: "Média", baixa: "Baixa" };
export const deadlines = {
  atrasado: "Atrasados",
  hoje: "Vencem nas próximas 4 horas",
  prazo: "Dentro do prazo",
  fila: "Sem responsável",
};
export const category = z.enum(Object.keys(categories) as (keyof typeof categories)[]);

export const status = z.enum(Object.keys(states) as (keyof typeof states)[]);
export const priority = z.enum(Object.keys(priorities) as (keyof typeof priorities)[]);
const body = z.string().trim().min(1).max(4000);
export const opening = z.object({
  topic: z.string().trim().min(3).max(140),
  description: body,
  category_key: category,
});
export const settings = z.object({
  agent: z.uuid(),
  enabled: z.boolean(),
  skills: z.array(category).min(1).max(5),
});
export const edit = z.discriminatedUnion("operation", [
  z.object({ operation: z.enum(["responder", "resolver"]), message: body }),
  z.object({ operation: z.enum(["andamento", "aguardando"]) }),
  z.object({ operation: z.literal("atribuir"), destination: z.uuid().nullable() }),
  z.object({
    operation: z.literal("avaliar"),
    score: z.coerce.number().int().min(1).max(5),
    message: z.string().trim().max(1000),
  }),
]);
export const ticket = z.object({
  id: z.uuid(),
  agent_id: z.uuid().nullable(),
  category,
  subject: z.string(),
  priority,
  status,
  opened_at: z.string(),
  due_at: z.string(),
  resolved_at: z.string().nullable(),
  rating: z.number().nullable(),
  feedback: z.string().nullable(),
});
export type Ticket = z.infer<typeof ticket>;
export const event = z.object({
  seq: z.number(),
  body: z.string(),
  actor_role: z.string().nullable(),
  kind: z.string(),
  occurred_at: z.string(),
  state: status,
});
export function late(t: Ticket, now = Date.now()) {
  return (t.resolved_at ? Date.parse(t.resolved_at) : now) > Date.parse(t.due_at);
}
