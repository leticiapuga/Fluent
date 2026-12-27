import { z } from "zod";
export const kinds = {
  compra: "Confirmação de compra",
  distribuir: "Distribuição de chamado",
  atribuido: "Aviso de atribuição",
  atraso: "Verificação de prazo",
  avaliar: "Solicitação de avaliação",
  email: "E-mail de teste",
};
export const states = {
  externo: "Na fila do n8n",
  enviado: "Aguardando confirmação",
  indeterminado: "Indeterminado",
  pendente: "Agendado",
  aguardando: "Aguardando atendente",
  repetir: "Nova tentativa",
  concluido: "Concluído",
  ignorado: "Sem ação necessária",
  falhou: "Falha definitiva",
};
const providers = {
  n8n: "n8n",
  nativo: "Nativo",
  email_teste: "E-mail de teste",
  admin: "Administrador",
};
const errors = {
  resposta: "Resposta ausente ou inválida",
  timeout: "Confirmação não recebida no prazo",
  autenticacao: "Autenticação recusada",
  contrato: "Dados incompatíveis",
  indisponivel: "Serviço indisponível",
  temporario: "Falha temporária",
};
export const kind = z.enum(Object.keys(kinds) as (keyof typeof kinds)[]);
export const state = z.enum(Object.keys(states) as (keyof typeof states)[]);
const failure = z
  .enum(Object.keys(errors) as (keyof typeof errors)[])
  .nullable()
  .transform((v) => v && errors[v]);
const run = z.object({
  id: z.number(),
  cycle: z.number(),
  attempt: z.number(),
  provider: z
    .enum(Object.keys(providers) as (keyof typeof providers)[])
    .transform((v) => providers[v]),
  started_at: z.string(),
  ended_at: z.string(),
  result: state.or(z.enum(["reprocessado", "fallback", "confirmado", "conciliado"])),
  error_code: failure,
});
const source = z.union([
  z.object({ order_id: z.uuid(), ticket_id: z.null() }),
  z.object({ ticket_id: z.uuid(), order_id: z.null() }),
]);
export const contract = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("compra"), order_id: z.uuid(), ticket_id: z.null() }),
  z.object({
    kind: z.enum(["distribuir", "atribuido", "atraso", "avaliar"]),
    ticket_id: z.uuid(),
    order_id: z.null(),
  }),
  z.object({ kind: z.literal("email"), recipient: z.uuid() }),
]);
export type AutomationEvent = z.infer<typeof contract>;
export const job = z
  .object({
    id: z.uuid(),
    state,
    attempts: z.int(),
    cycle: z.int(),
    created_at: z.string(),
    due_at: z.string(),
    error_code: failure,
    automation_runs: run.array(),
    test_mail: z.object({ subject: z.string(), body: z.string() }).nullable(),
  })
  .and(source)
  .and(contract);
export const notification = z.object({
  id: z.uuid(),
  message: z.string(),
  created_at: z.string(),
  read_at: z.string().nullable(),
  path: z.string().regex(/^\/area\/(atendimento|pedidos)\/[a-f0-9-]{36}$/),
});
export function pageNumber(input: unknown) {
  return (
    z
      .string()
      .regex(/^[1-9]\d{0,5}$/)
      .transform(Number)
      .safeParse(input).data ?? 1
  );
}
