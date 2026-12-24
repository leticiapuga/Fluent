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
    <section className="mt-10">
      <h1>Seu carrinho</h1>
      {erro && Object.hasOwn(errors, erro) && (
        <p role="alert" className="mt-6 rounded-xl bg-orange-50 p-4">
          {errors[erro]}
        </p>
      )}
      {!student && !guest ? (
        <p className="mt-6">Entre com uma conta de aluno ativa para comprar.</p>
      ) : !cart.items.length && !cart.unavailable.length ? (
        <p className="mt-6">Seu carrinho está vazio.</p>
      ) : (
        <CartSummary cart={cart} edit>
          {!cart.unavailable.length &&
            (cart.total > 99999999 ? (
              <p>Reduza o valor do carrinho para continuar.</p>
            ) : (
              <Link className="btn" href={student ? "/checkout" : "/entrar"}>
                {student ? "Revisar compra" : "Entrar para continuar"}
              </Link>
            ))}
          {guest && (
            <Link href="/cadastro" className="more">
              Criar conta de aluno
            </Link>
          )}
        </CartSummary>
      )}
      <div className="mt-8 flex flex-wrap gap-6">
        <Link className="more" href="/catalogo">
          Continuar no catálogo
        </Link>
        {student && (
          <Link className="more" href="/area/pedidos">
            Meus pedidos
          </Link>
        )}
      </div>
    </section>
  );
}
