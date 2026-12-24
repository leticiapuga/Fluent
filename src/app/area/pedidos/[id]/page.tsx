import Link from "next/link";
import { Panel } from "@/modules/identity/ui";
import { ownedOrder } from "@/modules/commerce/orders";
import { payment } from "@/modules/commerce/actions";
import { money, dateTime, statusText } from "@/modules/commerce/domain";
import { paymentConfig } from "@/modules/payments/config";
export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string; volta?: string }>;
}) {
  const order = await ownedOrder((await params).id);
  const { erro, volta } = await searchParams;
  const attempt = order.payment_attempts;
  const open = ["pendente", "recusado"].includes(order.state) && !attempt?.closed;
  const configured = !!paymentConfig();
  const messages = {
    aprovado: "Pagamento confirmado. Consulte a validade de cada acesso abaixo.",
    recusado: open
      ? "O cartão foi recusado. Tente novamente com outro cartão de teste."
      : "O pagamento falhou. Faça um novo pedido se quiser tentar novamente.",
    pendente: !attempt
      ? "Aguardando pagamento. Nenhum acesso foi liberado."
      : volta
        ? "Você voltou do Stripe. Retome o pagamento ou cancele o pedido."
        : "Se já pagou, aguarde a confirmação do Stripe e atualize a página.",
    cancelado: "Este pedido foi cancelado. Nenhum acesso foi liberado.",
  };
  return (
    <Panel signed title={statusText[order.state]}>
      <p className="break-all text-sm">
        Pedido #{order.id.slice(0, 8)} · {dateTime(order.created_at)}
        <br />
        {order.student_name} · {order.email}
      </p>
      <p role="status" className="rounded-xl bg-background p-4">
        {messages[order.state]}
      </p>
      {erro && open && (
        <p role="alert">
          Não foi possível concluir a operação. Confira a disponibilidade dos itens e
          atualize o pedido antes de tentar novamente.
        </p>
      )}
      {order.order_items.map((item) => {
        const access = item.access_grants;
        return (
          <article className="border-b border-border pb-4" key={item.product_id}>
            <strong>{item.title}</strong>
            <p>
              {item.access_days} dias · {money(item.price_cents)}
            </p>
            {access && (
              <>
                <p>Validade após esta compra até {dateTime(access.expires_at)}</p>
                <Link href={"/area/acesso/" + item.product_id}>Acessar produto</Link>
              </>
            )}
          </article>
        );
      })}
      <strong className="text-xl">Total · {money(order.total_cents)}</strong>
      {open && (
        <>
          {configured ? (
            <form action={payment.bind(null, order.id, false)}>
              <button>
                {attempt ? "Retomar pagamento" : "Pagar com Stripe Sandbox"}
              </button>
            </form>
          ) : (
            <p>Pagamento indisponível até configurar o Stripe Sandbox.</p>
          )}
          {(!attempt || configured) && (
            <form action={payment.bind(null, order.id, true)}>
              <button className="!bg-red-800">Cancelar pedido</button>
            </form>
          )}
          <a href={"/area/pedidos/" + order.id}>Atualizar situação</a>
        </>
      )}
      <Link href="/area/pedidos">Meus pedidos</Link>
    </Panel>
  );
}
