import { z } from "zod";
export const cartLimit = 40;
export const cartIds = z.array(z.uuid()).max(cartLimit);
export function money(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw Error("Valor inválido");
  return (
    "R$ " +
    Math.trunc(cents / 100).toLocaleString("pt-BR") +
    "," +
    (cents % 100).toString().padStart(2, "0")
  );
}
export const quoteSchema = z.record(
  z.uuid(),
  z.tuple([z.int().positive(), z.int().positive()]),
);
export type Quote = z.infer<typeof quoteSchema>;
export const statusText = {
  pendente: "Pagamento pendente",
  aprovado: "Pagamento aprovado",
  recusado: "Pagamento recusado",
  cancelado: "Pagamento cancelado",
};
export type State = keyof typeof statusText;
export const itemSchema = z.object({
  access_grants: z.object({ expires_at: z.string() }).nullable(),
  product_id: z.uuid(),
  title: z.string(),
  kind: z.enum(["curso", "ebook"]),
  price_cents: z.int().positive(),
  access_days: z.int().positive(),
});
export const orderSchema = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  student_name: z.string(),
  email: z.string(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  state: z.enum(["pendente", "aprovado", "recusado", "cancelado"]),
  total_cents: z.int().positive(),
  order_items: itemSchema.array().min(1),
  payment_attempts: z.object({ closed: z.boolean() }).nullable(),
});
export const orderQuery =
  "*,order_items(*,access_grants(expires_at)),payment_attempts(closed)" as const;
export type Order = z.infer<typeof orderSchema>;
export function dateTime(s: string) {
  return new Date(s).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}
