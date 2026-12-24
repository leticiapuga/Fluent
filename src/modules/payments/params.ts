import type Stripe from "stripe";
import type { Order } from "../commerce/domain";
export function checkoutParams(
  order: Order,
  attempt: string,
  origin: string,
): Stripe.Checkout.SessionCreateParams {
  const metadata = { fluent_order: order.id, fluent_attempt: attempt };
  const path = origin + "/area/pedidos/" + order.id;
  const items = [...order.order_items].sort((a, b) =>
    a.product_id.localeCompare(b.product_id),
  );
  if (items.reduce((n, i) => n + i.price_cents, 0) !== order.total_cents)
    throw Error("Total divergente");
  return {
    mode: "payment",
    locale: "pt-BR",
    allowed_payment_method_types: ["card"],
    customer_email: order.email,
    client_reference_id: order.id,
    metadata,
    payment_intent_data: { metadata },
    success_url: path,
    cancel_url: path + "?volta=1",
    line_items: items.map((i) => ({
      quantity: 1,
      price_data: {
        currency: "brl",
        unit_amount: i.price_cents,
        product_data: {
          name: i.title,
          description: "Acesso por " + i.access_days + " dias",
        },
      },
    })),
  };
}
