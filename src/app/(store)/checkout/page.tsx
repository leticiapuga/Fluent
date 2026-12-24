import Link from "next/link";
import { redirect } from "next/navigation";
import { session } from "@/modules/identity/session";
import { readCart } from "@/modules/commerce/cart";
import { CartSummary } from "@/modules/commerce/summary";
import { placeOrder } from "@/modules/commerce/actions";
import { paymentConfig } from "@/modules/payments/config";
export default async function Checkout() {
  const { person, email } = await session("aluno");
  const cart = await readCart();
  if (!cart.items.length || cart.unavailable.length || cart.total > 99999999)
    redirect("/carrinho");
  return (
    <section className="mt-10">
      <h1>Revise sua compra</h1>
      <p className="mt-5 break-all">
        {person.full_name} · {email}
      </p>
      <p className="mt-2 text-muted">
        O acesso começa após a confirmação do pagamento. Se já estiver ativo, os dias são
        somados ao prazo restante.
      </p>
      <CartSummary cart={cart}>
        {!paymentConfig() && (
          <p role="status">
            O Stripe Sandbox ainda não foi configurado. Você pode criar um pedido pendente
            e pagar depois.
          </p>
        )}
        <form action={placeOrder.bind(null, crypto.randomUUID(), cart.quote)}>
          <button className="btn w-full">Criar pedido</button>
        </form>
        <Link className="more" href="/carrinho">
          Editar carrinho
        </Link>
      </CartSummary>
    </section>
  );
}
