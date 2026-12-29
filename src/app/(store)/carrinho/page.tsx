import { T } from "@/components/language";
import { Plus } from "lucide-react";
import Link from "next/link";
import { readCart } from "@/modules/commerce/cart";
import { CartSummary } from "@/modules/commerce/summary";
const errors: Record<string, string> = {
  indisponivel: "Este produto não está disponível.",
  alterado:
    "O carrinho mudou. Revise preços, prazos e disponibilidade antes de confirmar.",
  pendente:
    "Há um pedido em aberto para um destes itens. Consulte seus pedidos antes de continuar.",
  invalido: "Não foi possível atualizar o carrinho.",
  limite: "O carrinho comporta até 40 produtos.",
};
export default async function Cart({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const cart = await readCart();
  const { erro } = await searchParams;
  const student = cart.role === "aluno",
    guest = cart.role === "visitante";
  return (
    <section className="cart mt-10">
      <h1>
        <T>Seu carrinho</T>
      </h1>
      {erro && Object.hasOwn(errors, erro) && (
        <p role="alert" className="mt-6 rounded-xl bg-orange-50 p-4">
          {errors[erro]}
        </p>
      )}
      {!student && !guest ? (
        <p className="mt-6">
          <T>Entre com uma conta de aluno ativa para comprar.</T>
        </p>
      ) : !cart.items.length && !cart.unavailable.length ? (
        <p className="mt-6">
          <T>Seu carrinho está vazio.</T>
        </p>
      ) : (
        <CartSummary cart={cart} edit>
          {!cart.unavailable.length &&
            (cart.total > 99999999 ? (
              <p>
                <T>Reduza o valor do carrinho para continuar.</T>
              </p>
            ) : (
              <Link className="btn" href={student ? "/checkout" : "/entrar"}>
                <T>{student ? "Continuar para confirmação" : "Entrar para continuar"}</T>
              </Link>
            ))}
          {guest && (
            <Link href="/cadastro" className="more">
              <T>Criar conta de aluno</T>
            </Link>
          )}
        </CartSummary>
      )}
      <div className="mt-8 flex flex-wrap gap-6">
        <Link className="more" href="/catalogo">
          <Plus aria-hidden size={18} />
          <T>Continuar comprando</T>
        </Link>
      </div>
    </section>
  );
}
