import { T } from "@/components/language";
import { Trash2 } from "lucide-react";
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
          <li className="flex items-center gap-3 py-5" key={item.id}>
            {"title" in item ? (
              <>
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <Link className="more" href={"/catalogo/" + item.slug}>
                    {item.title}
                  </Link>
                  <p className="text-sm text-muted">
                    <T>{item.kind === "curso" ? "Curso" : "E-book"}</T>{" "}
                    <T>· Acesso por</T> {item.access_days} <T>dias</T>
                  </p>
                </div>
                <strong>{money(item.price_cents)}</strong>
              </>
            ) : (
              <span>
                <T>Produto indisponível. Remova para continuar.</T>
              </span>
            )}
            {edit && (
              <form action={changeCart.bind(null, item.id, "remove")}>
                <button
                  aria-label={
                    "Remover " + ("title" in item ? item.title : "produto indisponível")
                  }
                  title="Remover item"
                  className="grid size-11 place-items-center rounded-xl text-red-700 transition-colors duration-200 hover:bg-red-50"
                >
                  <Trash2 aria-hidden size={19} />
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <Card className="grid gap-5 p-6">
        <h2 className="text-2xl">
          <T>Resumo da compra</T>
        </h2>
        <p className="flex flex-wrap justify-between gap-2">
          Subtotal <span>{money(cart.total)}</span>
        </p>
        <strong className="flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-xl">
          Total <span>{money(cart.total)}</span>
        </strong>
        {children}
        <p className="text-sm text-muted">
          <T>Ambiente de demonstração. Use apenas cartões de teste.</T>
        </p>
      </Card>
    </div>
  );
}
