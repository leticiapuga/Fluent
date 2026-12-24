import "server-only";
import Stripe from "stripe";
import { paymentConfig } from "./config";
import { paymentService } from "./service";
import { checkoutParams } from "./params";
import type { Order } from "../commerce/domain";

export async function checkout(order: Order, cancel: boolean) {
  const config = paymentConfig();
  if (!cancel && !config) throw Error("Sandbox não configurado");
  const db = paymentService();
  const { data: attempt, error } = await db.rpc("prepare_checkout", {
    target: order.id,
    buyer: order.student_id,
    cancel_order: cancel,
  });
  if (error) throw error;
  if (cancel && !attempt?.id) return;
  if (!config || !attempt?.id) throw Error("Pagamento indisponível");
  const stripe = new Stripe(config.STRIPE_SECRET_KEY, {
    maxNetworkRetries: 2,
    timeout: 10000,
  });
  // Never replay a create request after Stripe may have discarded its idempotency key.
  if (!attempt.session_id && Date.now() - Date.parse(attempt.created_at) > 23 * 3600000)
    throw Error("Conciliação necessária");
  const remote = attempt.session_id
    ? await stripe.checkout.sessions.retrieve(attempt.session_id)
    : await stripe.checkout.sessions.create(
        checkoutParams(order, attempt.id, config.APP_URL),
        { idempotencyKey: "fluent-" + attempt.id },
      );
  if (
    remote.livemode ||
    !remote.id.startsWith("cs_test_") ||
    remote.metadata?.fluent_attempt !== attempt.id ||
    remote.client_reference_id !== order.id ||
    remote.amount_total !== order.total_cents ||
    remote.currency !== "brl"
  )
    throw Error("Sessão divergente");
  if (!attempt.session_id) {
    const { error } = await db
      .from("payment_attempts")
      .update({ session_id: remote.id })
      .eq("id", attempt.id)
      .is("session_id", null);
    if (error) throw error;
  }
  if (cancel || remote.status === "expired") {
    const expired =
      remote.status === "open"
        ? await stripe.checkout.sessions.expire(remote.id)
        : remote;
    if (
      expired.status !== "expired" ||
      expired.payment_status !== "unpaid" ||
      expired.livemode
    )
      throw Error("Aguarde o webhook");
    const { error } = await db.rpc("apply_stripe_event", {
      event_key: "expire_" + remote.id,
      event_kind: "checkout.session.expired",
      event_time: new Date().toISOString(),
      target: order.id,
      attempt: attempt.id,
      stripe_session: remote.id,
      intent: null,
      cents: remote.amount_total,
      currency_code: remote.currency,
      outcome: "cancelado",
    });
    if (error) throw error;
    return;
  }
  if (
    remote.status === "open" &&
    remote.url &&
    new URL(remote.url).origin === "https://checkout.stripe.com"
  )
    return remote.url;
}
