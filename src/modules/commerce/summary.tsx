import Link from "next/link";
import { Card } from "@/components/ui/card";
import { money } from "./domain";
import { changeCart } from "./actions";
import type { readCart } from "./cart";
export function CartSummary({
  cart,
  edit = false,
  children,
}: {
  cart: Awaited<ReturnType<typeof readCart>>;
  edit?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-8 grid items-start gap-7 lg:grid-cols-[1.7fr_1fr]">
      <ul className="divide-y divide-border">
        {[
          ...cart.items,
          ...cart.unavailable.map((id) => ({ id, unavailable: true })),
        ].map((item) => (
          <li
            className="flex flex-wrap items-center justify-between gap-4 py-5"
            key={item.id}
          >
            {"title" in item ? (
              <>
                <div>
                  <Link className="more" href={"/catalogo/" + item.slug}>
                    {item.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {item.kind === "curso" ? "Curso" : "E-book"} · Acesso por{" "}
                    {item.access_days} dias
                  </p>
                </div>
                <strong>{money(item.price_cents)}</strong>
              </>
            ) : (
              <span>Produto indisponível. Remova para continuar.</span>
            )}
            {edit && (
              <form action={changeCart.bind(null, item.id, "remove")}>
                <button className="min-h-11 text-red-800 underline">
                  Remover
                  <span className="sr-only">
                    {" "}
                    {"title" in item ? item.title : "produto indisponível"}
                  </span>
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <Card className="grid gap-5 p-6">
        <h2 className="text-2xl">Resumo da compra</h2>
        <p className="flex flex-wrap justify-between gap-2">
          Subtotal <span>{money(cart.total)}</span>
        </p>
        <strong className="flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-xl">
          Total <span>{money(cart.total)}</span>
        </strong>
        {children}
        <p className="text-sm text-muted">
          Ambiente de demonstração. Use apenas cartões de teste.
        </p>
      </Card>
    </div>
  );
}
