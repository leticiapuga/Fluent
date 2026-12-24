import Stripe from "stripe";
import { z } from "zod";
import { signingKey } from "./config";
import type { State } from "../commerce/domain";
const metadata = z.object({ fluent_order: z.uuid(), fluent_attempt: z.uuid() });
const money = z.int().positive().max(99999999);
const pi = z.string().regex(/^pi_[a-zA-Z0-9_]+$/);
const checkout = z.object({
  object: z.literal("checkout.session"),
  id: z.string().startsWith("cs_test_"),
  livemode: z.literal(false),
  mode: z.literal("payment"),
  currency: z.literal("brl"),
  amount_total: money,
  client_reference_id: z.uuid(),
  payment_intent: pi.nullable(),
  payment_status: z.enum(["paid", "unpaid"]),
  status: z.enum(["complete", "expired"]),
  metadata,
});
const failure = z.object({
  object: z.literal("payment_intent"),
  id: pi,
  livemode: z.literal(false),
  currency: z.literal("brl"),
  amount: money,
  metadata,
});
const kinds = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "payment_intent.payment_failed",
];
export function verifyEvent(raw: string, signature: string, secret: string) {
  const event = Stripe.webhooks.constructEvent(raw, signature, signingKey.parse(secret));
  if (event.livemode !== false || !event.id.startsWith("evt_"))
    throw Error("Evento inválido");
  if (!kinds.includes(event.type)) return null;
  const obj = event.data.object;
  if (!("metadata" in obj) || !obj.metadata?.fluent_order) return null;
  const base = {
    event_key: event.id,
    event_kind: event.type,
    event_time: new Date(event.created * 1000).toISOString(),
    currency_code: "brl",
  };
  if (event.type === "payment_intent.payment_failed") {
    const f = failure.parse(obj);
    return {
      ...base,
      target: f.metadata.fluent_order,
      attempt: f.metadata.fluent_attempt,
      stripe_session: null,
      intent: f.id,
      cents: f.amount,
      outcome: "recusado" as const,
    };
  }
  const s = checkout.parse(obj);
  if (s.client_reference_id !== s.metadata.fluent_order) throw Error("Pedido divergente");
  let outcome: State;
  if (
    event.type === "checkout.session.expired" &&
    s.status === "expired" &&
    s.payment_status === "unpaid"
  )
    outcome = "cancelado";
  else if (s.status !== "complete") throw Error("Sessão inconsistente");
  else if (
    event.type === "checkout.session.async_payment_failed" &&
    s.payment_status === "unpaid"
  )
    outcome = "recusado";
  else if (
    ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(
      event.type,
    ) &&
    s.payment_status === "paid" &&
    s.payment_intent
  )
    outcome = "aprovado";
  else if (event.type === "checkout.session.completed" && s.payment_status === "unpaid")
    outcome = "pendente";
  else throw Error("Pagamento inconsistente");
  return {
    ...base,
    target: s.metadata.fluent_order,
    attempt: s.metadata.fluent_attempt,
    stripe_session: s.id,
    intent: s.payment_intent,
    cents: s.amount_total,
    outcome,
  };
}
