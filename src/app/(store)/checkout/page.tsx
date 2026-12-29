import { T } from "@/components/language";
import Link from "next/link";
import { redirect } from "next/navigation";
import { session } from "@/modules/identity/session";
import { readCart } from "@/modules/commerce/cart";
import { money } from "@/modules/commerce/domain";
import { CircleUserRound, LockKeyhole } from "lucide-react";
import { placeOrder } from "@/modules/commerce/actions";
import { paymentConfig } from "@/modules/payments/config";
export default async function Checkout() {
  const { person, email } = await session("aluno");
  const cart = await readCart();
  if (!cart.items.length || cart.unavailable.length || cart.total > 99999999)
    redirect("/carrinho");
  return (
    <section className="mx-auto mt-10 max-w-3xl">
      <p className="mb-2 text-sm font-bold text-primary">
        <T>Etapa 2 de 2</T>
      </p>
      <h1 className="text-3xl sm:text-4xl">
        <T>Confirmação da compra</T>
      </h1>
      <div className="my-6 flex items-center gap-4 rounded-2xl bg-deep p-5 text-white">
        <CircleUserRound size={30} aria-hidden className="shrink-0 text-lime" />
        <div className="wrap-anywhere">
          <strong>{person.full_name}</strong>
          <p className="text-sm">{email}</p>
        </div>
      </div>
      <div className="grid gap-5 rounded-3xl border border-border bg-card p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">
            <T>Itens do pedido</T>
          </h2>
          <Link className="more text-sm" href="/carrinho">
            <T>Editar carrinho</T>
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {cart.items.map((i) => (
            <li className="flex flex-wrap justify-between gap-2 py-3" key={i.id}>
              <div className="wrap-anywhere">
                {i.title}
                <p className="text-sm text-muted">
                  <T>Acesso por</T> {i.access_days} <T>dias</T>
                </p>
              </div>
              <strong>{money(i.price_cents)}</strong>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-border pt-4 text-xl font-bold">
          Total <span>{money(cart.total)}</span>
        </p>
        <p className="text-sm text-muted">
          <T>
            O acesso começa após o pagamento. Na renovação antecipada, os dias são somados
            ao prazo restante.
          </T>
        </p>
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <LockKeyhole size={17} aria-hidden />
          <T>Ambiente de teste. Nenhuma cobrança real.</T>
        </p>
        {!paymentConfig() && (
          <p role="status">
            <T>
              O Stripe Sandbox ainda não foi configurado. Você pode criar um pedido
              pendente e pagar depois.
            </T>
          </p>
        )}
        <form action={placeOrder.bind(null, crypto.randomUUID(), cart.quote)}>
          <button className="btn w-full">
            <T>Confirmar compra</T>
          </button>
        </form>
      </div>
    </section>
  );
}
